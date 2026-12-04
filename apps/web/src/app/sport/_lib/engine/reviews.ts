// selectRelevantReviews: the reviews that matter to this visitor (port of reviews/selector.py).
// Deterministic selection; the summary is the template one (no LLM).
import type { Lang, Level, PartReviewStat, ProductFacts, ReviewItem, ReviewSelection, SelectedReview, Stance } from "../types";
import { normalize } from "./text";
import { canonicalSport } from "./vocab";

const WEIGHTS = { keywords: 0.4, peer: 0.2, helpful: 0.15, verified: 0.1, recency: 0.1, length: 0.05 };
const WORD_RE = /[a-z0-9؀-ۿ]{3,}/g;
const MAX_REVIEWS = 5;

const THEMES: Record<string, string[]> = {
  comfort: ["confort", "comfort", "souple", "ergonom", "agreable", "doux", "mou"],
  brakes: ["frein", "brake", "freinage"],
  size_fit: ["taille", "pointure", "size", "fit", "grand", "petit", "serre", "ajuste"],
  durability: ["solide", "durable", "resist", "usure", "trou", "tient", "robust", "lavage", "lavages"],
  value: ["prix", "rapport qualite", "value", "cher", "budget", "promo"],
  weight: ["lourd", "leger", "poids", "light", "heavy"],
  gears: ["vitesse", "transmission", "gear", "derailleur", "cassette"],
  tires_grip: ["pneu", "tyre", "tire", "adherence", "grip", "crevaison"],
  assembly: ["montage", "assemblage", "livraison", "assembly", "delivery"],
  adventure: ["aventure", "adventure", "bikepacking", "voyage", "longue distance", "long distance", "chemin"],
};
// Bike part ids match the 3D viewer's PARTS; only parts explicitly named in the text count.
const PART_TERMS: Record<string, string[]> = {
  frame: ["cadre", "frame"],
  saddle: ["selle", "saddle"],
  tires: ["pneu", "tyre", "tire", "crevaison"],
  wheels: ["roue", "wheel", "jante"],
  brakes: ["frein", "brake", "freinage", "etrier"],
  rotors: ["disque", "rotor"],
  cassette: ["cassette", "pignon"],
  derailleur: ["derailleur", "transmission", "vitesse", "gear"],
  chain: ["chaine", "chain"],
  crankset: ["pedalier", "crankset"],
  fork: ["fourche", "fork"],
  suspension: ["suspension", "amortisseur"],
  cockpit: ["guidon", "potence", "handlebar", "poignee"],
  levers: ["levier", "manette", "shifter"],
};
const PART_EXACT = new Set(["tire", "gear"]);
const MAX_PART_REVIEWS = 3;
const SYNONYMS: Record<string, string[]> = {
  adventure: ["aventure", "adventure", "bikepacking", "voyage", "chemin"],
  fitness: ["forme", "fitness", "entrainement", "training", "sortie"],
  commute: ["travail", "ville", "commute", "quotidien"],
  comfort: ["confort", "comfort"],
  confort: ["confort", "comfort"],
};
const EXACT_STEMS = new Set(["fit", "size", "trou", "tient", "mou", "tire", "doux", "light", "grand", "petit", "prix"]);

const words = (text: string): string[] => text.match(WORD_RE) ?? [];
const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

function keywordsOf(interests: string[]): string[] {
  const out: string[] = [];
  for (const w of interests) out.push(...words(normalize(w)));
  for (const w of [...out]) out.push(...(SYNONYMS[w] ?? []));
  return [...new Set(out)].slice(0, 40);
}

function stemHit(stem: string, haystack: string, tokens: string[]): boolean {
  if (stem.includes(" ")) return haystack.includes(stem);
  if (EXACT_STEMS.has(stem)) return tokens.includes(stem);
  return tokens.some((t) => t.startsWith(stem));
}

function themesOf(item: ReviewItem): string[] {
  const haystack = normalize(`${item.title ?? ""} ${item.text}`);
  const tokens = words(haystack);
  return Object.entries(THEMES)
    .filter(([, stems]) => stems.some((stem) => stemHit(stem, haystack, tokens)))
    .map(([name]) => name);
}

function partsOf(item: ReviewItem): string[] {
  const tokens = words(normalize(`${item.title ?? ""} ${item.text}`));
  return Object.entries(PART_TERMS)
    .filter(([, stems]) => stems.some((stem) => (PART_EXACT.has(stem) ? tokens.includes(stem) : tokens.some((t) => t.startsWith(stem)))))
    .map(([name]) => name);
}

const stanceOf = (rating: number): Stance => (rating >= 4 ? "positive" : rating >= 3 ? "neutral" : "critical");

function score(item: ReviewItem, keywords: string[], userLevel: Level | null, sport: string | null, now: number): [number, string[]] {
  const haystack = normalize(`${item.title ?? ""} ${item.text}`);
  const tokens = new Set(words(haystack));
  const matched = keywords.filter((k) => tokens.has(k) || (k.length >= 5 && haystack.includes(k)));
  const kw = keywords.length ? Math.min(1, matched.length / 3) : 0;
  let peer = 0;
  if (userLevel && item.reviewer_level) {
    if (item.reviewer_level === userLevel) peer += 0.5;
    else if (userLevel === "intermediate" || item.reviewer_level === "intermediate") peer += 0.25;
  }
  if (sport && item.reviewer_sport && canonicalSport(item.reviewer_sport) === sport) peer += 0.5;
  const helpful = Math.min(1, Math.log1p(item.helpful_count) / Math.log1p(20));
  const verified = item.verified_purchase ? 1 : 0;
  const date = item.date ? Date.parse(item.date) : NaN;
  const recency = Number.isFinite(date) ? Math.exp(-Math.max(0, Math.floor((now - date) / 86_400_000)) / 365) : 0.3;
  const length = Math.min(1, item.text.length / 200);
  const total =
    WEIGHTS.keywords * kw + WEIGHTS.peer * peer + WEIGHTS.helpful * helpful + WEIGHTS.verified * verified + WEIGHTS.recency * recency + WEIGHTS.length * length;
  return [total, matched];
}

/** Top reviews by relevance, keeping one non-positive review when one exists (honest picture). */
function balanced(ranked: SelectedReview[], limit: number): SelectedReview[] {
  let chosen = ranked.slice(0, limit);
  if (limit >= 3 && chosen.length && chosen.every((s) => s.stance === "positive")) {
    const rest = ranked.slice(limit).filter((s) => s.stance !== "positive");
    if (rest.length) chosen = [...chosen.slice(0, -1), rest[0]];
  }
  return chosen;
}

function partStats(ranked: SelectedReview[]): Record<string, PartReviewStat> {
  const stats = new Map<string, PartReviewStat>();
  const byHelpful = [...ranked].sort((a, b) => b.review.helpful_count - a.review.helpful_count || cmp(a.review.review_id, b.review.review_id));
  for (const entry of byHelpful) {
    for (const part of entry.parts) {
      const st = stats.get(part) ?? { count: 0, positive: 0, neutral: 0, critical: 0, reviews: [] };
      stats.set(part, st);
      st.count += 1;
      st[entry.stance] += 1;
      if (st.reviews.length < MAX_PART_REVIEWS) st.reviews.push(entry);
    }
  }
  return Object.fromEntries([...stats.entries()].sort((a, b) => b[1].count - a[1].count || cmp(a[0], b[0])));
}

function templateSummary(sel: ReviewSelection, language: Lang): string {
  const n = sel.selected.length;
  const pos = sel.selected.filter((s) => s.stance === "positive").length;
  const crit = n - pos;
  const avg = String(Math.round((sel.selected.reduce((t, s) => t + s.review.rating, 0) / n) * 10) / 10);
  const topics = [...new Set(sel.selected.flatMap((s) => s.matched_on))].slice(0, 4);
  if (language === "fr") {
    let text = `${n} avis sélectionnés (note moyenne ${avg}/5) : ${pos} positif(s), ${crit} nuancé(s) ou critique(s).`;
    if (topics.length) text += ` Sujets qui vous intéressent : ${topics.join(", ")}.`;
    return text;
  }
  let text = `${n} selected reviews (average ${avg}/5): ${pos} positive, ${crit} mixed or critical.`;
  if (topics.length) text += ` Topics matching your interests: ${topics.join(", ")}.`;
  return text;
}

export function selectRelevantReviews(
  facts: ProductFacts,
  items: ReviewItem[],
  interests: string[],
  userLevel: Level | null,
  language: Lang,
  now = Date.now(),
): ReviewSelection {
  const sel: ReviewSelection = {
    product_id: facts.product_id,
    selected: [],
    considered: items.length,
    theme_counts: {},
    part_stats: {},
    average_rating_considered: null,
    product_rating_average: facts.rating.average,
    product_rating_count: facts.rating.count,
    summary: null,
    summary_source: null,
    personalized: false,
    warnings: [],
  };
  if (!items.length) {
    sel.warnings.push("no reviews available for this product");
    return sel;
  }
  const keywords = keywordsOf(interests);
  sel.personalized = keywords.length > 0 || userLevel !== null;
  sel.average_rating_considered = Math.round((items.reduce((t, r) => t + r.rating, 0) / items.length) * 100) / 100;
  const counts: Record<string, number> = {};
  for (const item of items) for (const theme of themesOf(item)) counts[theme] = (counts[theme] ?? 0) + 1;
  sel.theme_counts = Object.fromEntries(Object.entries(counts).sort((a, b) => b[1] - a[1] || cmp(a[0], b[0])));

  const ranked: SelectedReview[] = items.map((item) => {
    const [s, matched] = score(item, keywords, userLevel, facts.sport, now);
    return { review: item, relevance: Math.round(s * 1000) / 1000, matched_on: matched, themes: themesOf(item), stance: stanceOf(item.rating), parts: partsOf(item) };
  });
  ranked.sort((a, b) => b.relevance - a.relevance || cmp(a.review.review_id, b.review.review_id));
  sel.part_stats = partStats(ranked);
  sel.selected = balanced(ranked, MAX_REVIEWS);
  sel.summary = templateSummary(sel, language);
  sel.summary_source = "template";
  return sel;
}
