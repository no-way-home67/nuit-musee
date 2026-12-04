// Adaptive description (port of adaptive_description/generator.py + templates.py).
// Without an LLM every product gets the deterministic template, built only from verified facts.
import type { AdaptiveDescription, Lang, Level, ProductFacts } from "../types";
import { cleanLine, dedupe, firstSentences, truncate } from "./text";
import { sportLabel, typeLabel } from "./vocab";

const MAX_HIGHLIGHTS: Record<Level, number> = { amateur: 4, intermediate: 6, professional: 10 };
const MAX_BENEFITS: Record<Level, number> = { amateur: 4, intermediate: 5, professional: 6 };
const ROUNDS: Record<Level, number> = { amateur: 1, intermediate: 2, professional: 50 };
const MAX_CARE: Record<Level, number> = { amateur: 2, intermediate: 3, professional: 4 };
const ITEM_CHARS = 300;

const GROUP_PRIORITY: Record<string, string[]> = {
  bike: ["drivetrain", "brakes", "frame_geometry", "tires_wheels", "terrain", "maintenance", "other"],
  socks: ["material", "comfort", "resistance", "size", "pack_quantity", "sporting_usage"],
};

const FR_LABELS: Record<string, string> = { Weight: "Poids", Sizes: "Tailles", Composition: "Composition", Colors: "Coloris" };

const TEXT = {
  fr: {
    forSport: (type: string, sport: string) => `${type} pour ${sport}`,
    warranty: (n: number) => `Garantie : ${n} an(s).`,
    spareParts: "Pièces détachées disponibles via le lien du fabricant.",
    userGuide: "Un guide d'utilisation est disponible.",
    limits: (text: string) => `Limite indiquée : ${text}`,
    sizes: (sizes: string) => `Tailles disponibles : ${sizes}.`,
    colors: (colors: string) => `Coloris : ${colors}.`,
  },
  en: {
    forSport: (type: string, sport: string) => `${type} for ${sport}`,
    warranty: (n: number) => `Warranty: ${n} year(s).`,
    spareParts: "Spare parts are available through the manufacturer's link.",
    userGuide: "A user guide is available.",
    limits: (text: string) => `Stated limit: ${text}`,
    sizes: (sizes: string) => `Sizes: ${sizes}.`,
    colors: (colors: string) => `Colours: ${colors}.`,
  },
};

function lines(facts: ProductFacts): [string, string][] {
  if (!Object.keys(facts.spec_groups).length && Object.keys(facts.specs).length) {
    return Object.entries(facts.specs).map(([k, v]) => ["specs", cleanLine(`${k}: ${v}`)]);
  }
  const order = GROUP_PRIORITY[facts.product_type];
  let groups = Object.keys(facts.spec_groups);
  if (order) groups = [...order.filter((g) => g in facts.spec_groups), ...groups.filter((g) => !order.includes(g))];
  const out: [string, string][] = [];
  for (const g of groups) for (const line of facts.spec_groups[g]) if (cleanLine(line)) out.push([g, cleanLine(line)]);
  return out;
}

/** Round-robin over groups so highlights cover several aspects of the product. */
function pickBalanced(items: [string, string][], limit: number, rounds: number): string[] {
  const byGroup = new Map<string, string[]>();
  for (const [group, line] of items) {
    if (!byGroup.has(group)) byGroup.set(group, []);
    byGroup.get(group)!.push(line);
  }
  const picked: string[] = [];
  for (let r = 0; r < rounds; r++) {
    for (const queue of byGroup.values()) {
      if (queue.length && picked.length < limit) picked.push(queue.shift()!);
    }
  }
  return dedupe(picked.map((p) => truncate(p, ITEM_CHARS))).slice(0, limit);
}

function end(text: string): string {
  const t = text.trim();
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

type Payload = Pick<
  AdaptiveDescription,
  "title" | "summary" | "main_benefits" | "technical_highlights" | "usage_advice" | "maintenance_advice" | "audio_summary_text"
>;

export function buildDescriptionPayload(facts: ProductFacts, level: Level, language: Lang): Payload {
  const t = language === "fr" ? TEXT.fr : TEXT.en;
  const amateur = level === "amateur";
  const pro = level === "professional";
  const kind = t.forSport(typeLabel(facts.product_type, language), sportLabel(facts.sport, language));
  const baseText = firstSentences(facts.catchline || facts.primary_use || facts.description, pro ? 3 : 2, 400);
  const brand = facts.brand ? ` (${facts.brand})` : "";
  const summary = !pro
    ? baseText
      ? `${facts.name}${brand}. ${baseText}`.trim()
      : `${facts.name}${brand}. ${kind}.`
    : `${facts.name}${brand} - ${kind}. ${baseText}`.trim();

  let benefits = dedupe(facts.benefits.filter((b) => cleanLine(b.text)).map((b) => truncate(cleanLine(b.text), ITEM_CHARS))).slice(0, MAX_BENEFITS[level]);
  if (!benefits.length) {
    benefits = dedupe(facts.features.filter((f) => f.text).map((f) => truncate(firstSentences(f.text, 1, 250), ITEM_CHARS))).slice(0, MAX_BENEFITS[level]);
  }

  const benefitBlob = benefits.join(" ").toLowerCase();
  const valueOf = (line: string) => (line.includes(":") ? line.split(":").slice(1).join(":") : line).trim().toLowerCase();
  let picked = lines(facts).filter(([g, line]) => g !== "maintenance" && (pro || !benefitBlob.includes(valueOf(line))));
  if (language === "fr") {
    picked = picked.map(([g, line]) => {
      if (!line.includes(":")) return [g, line];
      const i = line.indexOf(":");
      const label = line.slice(0, i);
      return [g, (FR_LABELS[label] ?? label) + line.slice(i)];
    });
  }
  const highlights = pickBalanced(picked, MAX_HIGHLIGHTS[level], ROUNDS[level]);

  const usage: string[] = [];
  if (facts.primary_use) usage.push(truncate(firstSentences(facts.primary_use, 1, 300), ITEM_CHARS));
  if (pro) usage.push(...facts.limitations.slice(0, 3).map((x) => truncate(t.limits(x), ITEM_CHARS)));
  if (facts.sizes.length) usage.push(t.sizes(facts.sizes.slice(0, 12).join(", ")));
  if (pro && facts.colors.length) usage.push(t.colors(facts.colors.slice(0, 8).join(", ")));

  const care = dedupe(facts.maintenance_advice.map((x) => truncate(cleanLine(x), ITEM_CHARS)).filter(Boolean)).slice(0, MAX_CARE[level]);
  if (!amateur && facts.warranty_years) care.push(t.warranty(facts.warranty_years));
  if (pro) {
    if (facts.spare_parts_url) care.push(t.spareParts);
    if (facts.user_guide_url) care.push(t.userGuide);
  }

  const audioParts = [facts.name];
  if (baseText) audioParts.push(firstSentences(baseText, 1, 220));
  audioParts.push(...benefits.slice(0, 2).map((b) => truncate(b, 140)));
  const audio = truncate(audioParts.map(end).join(" "), 600);

  return {
    title: truncate(facts.name, 140),
    summary: truncate(summary, 700),
    main_benefits: benefits,
    technical_highlights: highlights,
    usage_advice: dedupe(usage).slice(0, 6),
    maintenance_advice: care,
    audio_summary_text: audio,
  };
}

/** Deterministic UI sections to show, in order, for the given level. */
export function suggestedSections(facts: ProductFacts, level: Level): string[] {
  if (level === "amateur") {
    const sections = ["summary", "main_benefits", "key_points", "usage_advice"];
    if (facts.maintenance_advice.length) sections.push("maintenance_advice");
    return sections;
  }
  if (level === "intermediate") {
    const sections = ["summary", "main_benefits", "technical_highlights", "usage_advice"];
    if (facts.maintenance_advice.length || facts.warranty_years) sections.push("maintenance_advice");
    return sections;
  }
  const sections = ["summary", "technical_highlights", "main_benefits"];
  if (facts.sizes.length || facts.compat_tokens.length) sections.push("sizing_and_compatibility");
  sections.push("usage_advice");
  if (facts.maintenance_advice.length || facts.spare_parts_url || facts.warranty_years) sections.push("maintenance_and_spare_parts");
  return sections;
}

/** Template description for a level (no LLM call is ever made from this site). */
export function templateDescription(facts: ProductFacts, level: Level, language: Lang): AdaptiveDescription {
  const warnings: string[] = [];
  if (!facts.benefits.length && !facts.features.length) warnings.push("limited product data: description is short");
  if (level === "professional" && !(Object.keys(facts.spec_groups).length || Object.keys(facts.specs).length)) {
    warnings.push("no technical specifications available in the product data");
  }
  return {
    product_id: facts.product_id,
    expertise_level: level,
    expertise_level_assumed: false,
    language,
    suggested_sections: suggestedSections(facts, level),
    generated_by: "template",
    warnings,
    ...buildDescriptionPayload(facts, level, language),
  };
}
