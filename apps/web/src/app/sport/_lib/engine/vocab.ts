// Controlled vocabularies (port of ai_engine/vocab.py): sports and product types.
import { normalize } from "./text";

const ARABIC = "؀-ۿ";

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** One regex matching any alias as a whole word (plural endings allowed). */
export function compileAliases(aliases: string[]): RegExp {
  const parts: string[] = [];
  for (const alias of aliases) {
    const n = normalize(alias);
    if (!n) continue;
    const esc = escapeRe(n).replace(/ /g, "[ ]+");
    if (new RegExp(`[${ARABIC}]`).test(n)) {
      parts.push(`(?<![${ARABIC}])(?:ال|لل|ب|ل|و)?${esc}(?:ات|ين|ون|يه|ي|ه)?(?![${ARABIC}])`);
    } else {
      parts.push(`(?<![a-z0-9])${esc}(?:s|x|es)?(?![a-z0-9])`);
    }
  }
  return parts.length ? new RegExp(parts.join("|")) : /(?!x)x/;
}

const SPORT_ALIASES: Record<string, string[]> = {
  cycling: [
    "velo", "cyclisme", "cyclotourisme", "gravel", "vtt", "mtb", "bike", "bicycle",
    "cycling", "mountain bike", "bikepacking", "road bike", "velo de route",
    "دراجة", "دراجات", "ركوب الدراجات",
  ],
  tennis: ["tennis", "تنس"],
  padel: ["padel", "بادل"],
  badminton: ["badminton", "بادمنتون"],
  squash: ["squash", "سكواش"],
  running: ["course a pied", "running", "jogging", "courir", "ركض", "جري"],
  football: ["football", "soccer", "كرة القدم"],
  basketball: ["basketball", "basket ball", "كرة السلة"],
  swimming: ["natation", "nage", "swimming", "swim", "سباحة"],
  hiking: ["randonnee", "rando", "hiking", "trekking"],
  fitness: ["fitness", "musculation", "gym", "crossfit"],
  yoga: ["yoga", "يوغا"],
  skiing: ["ski", "skiing", "سكي"],
};
const SPORT_RES = Object.entries(SPORT_ALIASES).map(([sport, a]) => [sport, compileAliases(a)] as const);

/** Canonical sports mentioned in already-normalized text, in text order. */
export function detectSports(textNorm: string): string[] {
  const hits: [number, string][] = [];
  for (const [sport, rx] of SPORT_RES) {
    const m = rx.exec(textNorm);
    if (m) hits.push([m.index, sport]);
  }
  hits.sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0));
  return hits.map(([, s]) => s);
}

export function canonicalSport(label: string | null | undefined): string | null {
  const n = normalize(label);
  if (!n) return null;
  const found = detectSports(n);
  return found.length ? found[0] : n;
}

// (type, subtype, aliases): first matching rule wins (accessories before bikes).
const PRODUCT_TYPE_RULES: [string, string | null, string[]][] = [
  ["helmet", null, ["casque", "helmet", "خوذة"]],
  ["bike_light", null, [
    "eclairage", "lumiere", "feu avant", "feu arriere", "lampe velo", "phare velo",
    "bike light", "bicycle light", "front light", "rear light", "headlight", "tail light", "اضاءة",
  ]],
  ["repair_kit", null, ["kit de reparation", "kit reparation", "kit crevaison", "rustine", "repair kit", "puncture kit", "tire repair", "tyre repair"]],
  ["pump", null, ["pompe", "pump", "مضخة"]],
  ["rack", null, ["porte bagage", "porte bagages", "rack", "luggage rack"]],
  ["bike_bag", null, ["sacoche", "bike bag", "saddle bag", "frame bag", "handlebar bag", "bikepacking bag", "pannier"]],
  ["gloves", null, ["gant", "glove", "قفاز"]],
  ["bottle", null, ["gourde", "bidon", "water bottle", "bottle", "hydratation", "hydration"]],
  ["socks", null, ["chaussette", "sock", "جوارب"]],
  ["shoes", null, ["chaussure", "shoe", "sneaker", "حذاء"]],
  ["shorts", null, ["cuissard", "shorts", "short de"]],
  ["jersey", null, ["maillot", "jersey"]],
  ["tennis_balls", null, ["balle de tennis", "balles de tennis", "tennis ball"]],
  ["tennis_racket", null, ["raquette de tennis", "tennis racket", "tennis racquet"]],
  ["overgrip", null, ["surgrip", "overgrip"]],
  ["racket", null, ["raquette", "racket", "racquet", "مضرب"]],
  ["spare_part", null, ["piece detachee", "pieces detachees", "spare part", "derailleur hanger"]],
  ["lubricant", null, ["lubrifiant", "huile de chaine", "chain lube", "lubricant"]],
  ["bike_tool", null, ["outil velo", "bike tool", "multi outil", "multitool", "multi tool"]],
  ["tire", null, ["pneu", "tire", "tyre"]],
  ["bike", "electric", ["velo electrique", "e bike", "ebike", "vae", "electric bike"]],
  ["bike", "mountain", ["vtt", "mtb", "mountain bike", "mountainbike", "velo de montagne", "دراجة جبلية"]],
  ["bike", "road", ["velo de route", "velo route", "road bike", "velo de course", "velo course", "velo de competition", "racing bike"]],
  ["bike", "gravel", ["gravel"]],
  ["bike", "city", ["velo de ville", "velo ville", "velo urbain", "city bike", "velo hollandais"]],
  ["bike", "trekking", ["vtc", "velo tout chemin", "trekking bike", "hybrid bike"]],
  ["bike", null, ["velo", "bike", "bicycle", "دراجة", "دراجات"]],
];
const TYPE_RES = PRODUCT_TYPE_RULES.map(([t, s, a]) => [t, s, compileAliases(a)] as const);

export const TYPE_DEFAULT_SPORT: Record<string, string> = {
  bike: "cycling", bike_light: "cycling", bike_bag: "cycling", rack: "cycling",
  bike_tool: "cycling", tennis_racket: "tennis", tennis_balls: "tennis", overgrip: "tennis",
};

const TYPE_LABELS: Record<string, { fr: string; en: string }> = {
  bike: { fr: "vélo", en: "bike" },
  socks: { fr: "chaussettes", en: "socks" },
  helmet: { fr: "casque", en: "helmet" },
  bike_light: { fr: "éclairage vélo", en: "bike light" },
  repair_kit: { fr: "kit de réparation", en: "repair kit" },
  pump: { fr: "pompe", en: "pump" },
  rack: { fr: "porte-bagages", en: "luggage rack" },
  bike_bag: { fr: "sacoche", en: "bike bag" },
  gloves: { fr: "gants", en: "gloves" },
  bottle: { fr: "gourde", en: "water bottle" },
  shoes: { fr: "chaussures", en: "shoes" },
  shorts: { fr: "short", en: "shorts" },
  jersey: { fr: "maillot", en: "jersey" },
  tennis_racket: { fr: "raquette de tennis", en: "tennis racket" },
  tennis_balls: { fr: "balles de tennis", en: "tennis balls" },
  overgrip: { fr: "surgrip", en: "overgrip" },
  racket: { fr: "raquette", en: "racket" },
  spare_part: { fr: "pièce détachée", en: "spare part" },
  lubricant: { fr: "lubrifiant", en: "lubricant" },
  bike_tool: { fr: "outil vélo", en: "bike tool" },
  tire: { fr: "pneu", en: "tire" },
  generic: { fr: "produit", en: "product" },
};

const SPORT_LABELS: Record<string, { fr: string; en: string }> = {
  cycling: { fr: "le cyclisme", en: "cycling" },
  tennis: { fr: "le tennis", en: "tennis" },
  padel: { fr: "le padel", en: "padel" },
  badminton: { fr: "le badminton", en: "badminton" },
  squash: { fr: "le squash", en: "squash" },
  running: { fr: "la course à pied", en: "running" },
  football: { fr: "le football", en: "football" },
  basketball: { fr: "le basketball", en: "basketball" },
  swimming: { fr: "la natation", en: "swimming" },
  hiking: { fr: "la randonnée", en: "hiking" },
  fitness: { fr: "le fitness", en: "fitness" },
  yoga: { fr: "le yoga", en: "yoga" },
  skiing: { fr: "le ski", en: "skiing" },
};

export function detectProductType(textNorm: string): [string, string | null] | null {
  for (const [ptype, subtype, rx] of TYPE_RES) {
    if (rx.test(textNorm)) return [ptype, subtype];
  }
  return null;
}

export function typeLabel(ptype: string, language: string): string {
  const labels = TYPE_LABELS[ptype] ?? TYPE_LABELS.generic;
  return language === "fr" ? labels.fr : labels.en;
}

export function sportLabel(sport: string | null, language: string): string {
  if (!sport) return language === "fr" ? "le sport" : "your sport";
  const labels = SPORT_LABELS[sport];
  if (labels) return language === "fr" ? labels.fr : labels.en;
  return sport;
}
