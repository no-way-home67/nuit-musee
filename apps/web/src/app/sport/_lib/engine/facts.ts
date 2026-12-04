// analyzeProduct: raw Decathlon catalogue JSON -> ProductFacts (port of product_intelligence/analyzer.py).
// Everything returned comes from the input data; missing information is listed in missing_fields.
import type { Benefit, ProductFacts } from "../types";
import { cleanLine, dedupe, firstSentences, fmtG, normalize, parseNumber, splitLines, stripHtml, truncate } from "./text";
import { TYPE_DEFAULT_SPORT, canonicalSport, detectProductType, detectSports } from "./vocab";

type Raw = Record<string, unknown>;

const NOT_APPLICABLE = new Set(["non concerne", "non applicable", "n/a", "na", "-", "aucun", "none"]);
const MAX_VALUE_CHARS = 220;

function s(value: unknown): string | null {
  if (typeof value === "string") return value.trim() || null;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return null;
}
function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}
function dicts(value: unknown): Raw[] {
  return list(value).filter((x): x is Raw => typeof x === "object" && x !== null && !Array.isArray(x));
}
function obj(value: unknown): Raw | null {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Raw) : null;
}
function num(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string") return parseNumber(value);
  return null;
}
function capitalize(label: string): string {
  return label ? label[0].toUpperCase() + label.slice(1) : label;
}

export function analyzeProduct(d: Raw): ProductFacts {
  const productId = s(d.supermodelId);
  if (!productId) throw new Error("catalogue product has an empty 'supermodelId'");
  const name = s(d.webLabel) ?? s(d.natureLabel) ?? productId;

  const nature = obj(d.commercialProductNature);
  const natureLabel = nature ? s(nature.label) : null;
  const natureText = normalize([s(d.natureLabel), natureLabel].filter(Boolean).join(" "));
  const found = detectProductType(natureText) ?? detectProductType(normalize(name));
  const [ptype, subtype] = found ?? ["generic", null];

  const designedFor = stripHtml(s(d.designedFor));
  const catchline = cleanLine(s(d.catchline));
  const description = stripHtml(s(d.description));

  const [specs, levels] = specsOf(d);
  const benefits = benefitsOf(d);
  const features = featuresOf(d);
  const { variants, price, available } = variantsAndPrice(d);
  const sizes = dedupe(variants.flatMap((v) => v.sizes_all));
  const colors = dedupe(variants.flatMap((v) => v.colors));
  const composition = s(dicts(d.models).map((m) => s(m.composition)).find(Boolean) ?? null);
  const weight = weightOf(d);

  let disciplines = dedupe(dicts(d.sports).map((x) => s(x.sportLabel) ?? ""));
  if (!disciplines.length) disciplines = dedupe(dicts(d.sportDisciplines).map((x) => s(x.name) ?? ""));
  let sports = dedupe(
    [...disciplines, ...dicts(d.sportGroups).map((g) => s(g.sportGroupLabel) ?? "")].map((x) => canonicalSport(x)).filter(Boolean),
  );
  const primaryText = normalize([name, catchline, designedFor, s(d.supermodelPath) ?? ""].join(" "));
  const fromText = detectSports(primaryText).filter((x) => sports.includes(x));
  const sport = fromText[0] ?? sports[0] ?? TYPE_DEFAULT_SPORT[ptype] ?? null;
  if (sport && !sports.includes(sport)) sports = [sport, ...sports];

  const maintenance = dedupe([...splitLines(s(d.maintenanceAdv)), ...dicts(d.careInstructions).map((c) => s(c.name) ?? "")]);
  const careSymbols = dedupe(dicts(d.careSymbols).map((c) => s(c.careSymbolLabel) ?? ""));
  const storage = splitLines(s(d.storageAdv));
  const limitations = dedupe([s(d.usageRestriction) ?? ""]);
  const [warrantyYears, warrantyText] = warrantyOf(s(d.guarantee));

  const ratingRaw = obj(d.reviews) ?? {};
  const average = num(ratingRaw.notation);
  const count = num(ratingRaw.count);
  const climate = obj(d.climateImpactKgCO2e);
  const co2 = climate ? num(climate.total) : null;
  const spareUrl = dicts(d.models).map((m) => s(m.sparePartsUrl)).find(Boolean) ?? null;
  const categories = dedupe(
    list(d.categoriesNames)
      .filter((path): path is unknown[] => Array.isArray(path) && path.length > 0)
      .map((path) => s(path[path.length - 1]) ?? ""),
  ).slice(0, 40);

  const facts: ProductFacts = {
    product_id: productId,
    name,
    brand: s(d.brandLabel),
    product_type: ptype,
    product_subtype: subtype,
    sport,
    sports,
    disciplines,
    primary_use: firstSentences(designedFor || catchline || description, 2, 300) || null,
    target_expertise: targetExpertise(levels),
    categories,
    catchline: catchline || null,
    description: description || null,
    specs,
    spec_groups: {},
    benefits,
    features,
    composition,
    materials: materialsOf(composition),
    weight_kg: weight,
    colors,
    sizes,
    variants,
    maintenance_advice: maintenance,
    care_symbols: careSymbols,
    storage_advice: storage,
    limitations,
    warranty_years: warrantyYears,
    warranty_text: warrantyText,
    lab_tests: stripHtml(s(d.labTests)) || null,
    user_guide_url: s(d.notice),
    spare_parts_url: spareUrl,
    url: s(d.url),
    price,
    available,
    rating: {
      average: average !== null && average >= 0 && average <= 5 ? average : null,
      count: count !== null && count >= 0 ? Math.trunc(count) : null,
    },
    co2_kg: co2 !== null ? Math.round(co2 * 100) / 100 : null,
    compat_tokens: compatTokens(ptype, specs, benefits),
    data_source: "decathlon_catalogue",
    missing_fields: [],
  };
  facts.spec_groups = specGroups(facts);
  facts.missing_fields = missingFields(facts);
  return facts;
}

function specsOf(d: Raw): [Record<string, string>, string[]] {
  const grouped = new Map<string, string[]>();
  const levels: string[] = [];
  for (const item of dicts(d.structurationValues)) {
    const label = s(item.structurationTypeLabel);
    const value = s(item.structurationValueLabel);
    if (!label || !value || NOT_APPLICABLE.has(normalize(value))) continue;
    const values = grouped.get(label) ?? [];
    if (!grouped.has(label)) grouped.set(label, values);
    if (!values.includes(value)) values.push(value);
    if (normalize(label) === "niveau de pratique") levels.push(value);
  }
  const specs: Record<string, string> = {};
  for (const [label, values] of grouped) specs[label] = values.join(", ");
  return [specs, levels];
}

const PRO_LEVEL_RE = /\b(?:confirme|expert|avance|professionnel|competition)\b/;

function targetExpertise(levels: string[]): ProductFacts["target_expertise"] {
  const mapped = new Set<string>();
  for (const value of levels) {
    const n = normalize(value);
    if (n.includes("debutant") || n.includes("beginner")) mapped.add("amateur");
    else if (PRO_LEVEL_RE.test(n)) mapped.add("professional");
    else if (n.includes("tous niveaux") || n.includes("all levels")) mapped.add("all");
  }
  if (!mapped.size) return "unknown";
  if (mapped.has("amateur") && mapped.has("professional")) return "all";
  const specific = [...mapped].filter((x) => x !== "all");
  return (specific[0] as ProductFacts["target_expertise"]) ?? "all";
}

function benefitsOf(d: Raw): Benefit[] {
  const out: Benefit[] = [];
  for (const item of dicts(d.productBenefits)) {
    const label = s(item.productBenefitLabel);
    const text = cleanLine(s(item.productBenefitValue));
    if (label && text) out.push({ label, text });
  }
  return out;
}

function featuresOf(d: Raw): { title: string; text: string }[] {
  const out: { title: string; text: string }[] = [];
  for (const item of dicts(d.functionalities)) {
    const title = cleanLine(s(item.functionalityTitle));
    const text = stripHtml(s(item.functionalityValue));
    if (title && text) out.push({ title, text });
  }
  return out;
}

function variantsAndPrice(d: Raw) {
  const variants: ProductFacts["variants"] = [];
  const allPrices: number[] = [];
  const availablePrices: number[] = [];
  let currency: string | null = null;
  dicts(d.models).forEach((model, index) => {
    const skus = dicts(model.skus).sort((a, b) => (num(a.sizeValueSortOrder) ?? 0) - (num(b.sizeValueSortOrder) ?? 0));
    const sizesAll: string[] = [];
    const sizesAvailable: string[] = [];
    const prices: number[] = [];
    const availableModelPrices: number[] = [];
    let modelCurrency: string | null = null;
    let modelAvailable = false;
    for (const sku of skus) {
      const size = s(sku.size) ?? s(sku.sizeValueLabel);
      const isAvailable = sku.availability === true;
      const price = num(sku.price);
      modelCurrency = modelCurrency ?? s(sku.currency);
      if (size) {
        sizesAll.push(size);
        if (isAvailable) sizesAvailable.push(size);
      }
      if (price !== null && price >= 0) {
        prices.push(price);
        if (isAvailable) availableModelPrices.push(price);
      }
      modelAvailable = modelAvailable || isAvailable;
    }
    currency = currency ?? modelCurrency;
    allPrices.push(...prices);
    availablePrices.push(...availableModelPrices);
    const chosen = availableModelPrices.length ? availableModelPrices : prices;
    variants.push({
      variant_id: s(model.modelId) ?? `model-${index}`,
      label: s(model.webLabel),
      colors: dedupe(dicts(model.colors).map((c) => s(c.colorLabel) ?? "")),
      sizes_all: dedupe(sizesAll),
      sizes_available: dedupe(sizesAvailable),
      available: modelAvailable,
      price: chosen.length ? Math.min(...chosen) : null,
      currency: modelCurrency,
    });
  });
  const chosenPrices = availablePrices.length ? availablePrices : allPrices;
  return {
    variants,
    price: {
      min: chosenPrices.length ? Math.min(...chosenPrices) : null,
      max: chosenPrices.length ? Math.max(...chosenPrices) : null,
      currency,
    },
    available: variants.some((v) => v.available),
  };
}

function weightOf(d: Raw): number | null {
  const raw = s(d.communicationWeight);
  if (raw) {
    const m = /(\d+(?:[.,]\d+)?)\s*(kg|g)\b/.exec(normalize(raw));
    if (m) {
      const value = Number(m[1].replace(",", "."));
      return m[2] === "g" ? Math.round((value / 1000) * 10000) / 10000 : value;
    }
  }
  for (const model of dicts(d.models)) {
    for (const sku of dicts(model.skus)) {
      const w = obj(sku.weight);
      if (w && normalize(s(w.unitText)) === "kg") {
        const value = num(w.value);
        if (value !== null) return value;
      }
    }
  }
  return null;
}

function warrantyOf(raw: string | null): [number | null, string | null] {
  if (!raw) return [null, null];
  const lines = splitLines(raw);
  if (!lines.length) return [null, null];
  const years = /^\d+$/.test(lines[0]) ? Number(lines[0]) : null;
  const rest = years !== null ? lines.slice(1).join(" ") : lines.join(" ");
  return [years, rest || null];
}

function materialsOf(composition: string | null): string[] {
  if (!composition) return [];
  const body = composition.includes(":") ? composition.split(":").slice(1).join(":") : composition;
  return dedupe(body.split(",").map((part) => part.replace(/[\d.,]+\s*%\s*/g, "").trim()));
}

function compatTokens(ptype: string, specs: Record<string, string>, benefits: Benefit[]): string[] {
  if (ptype !== "bike") return [];
  const tokens: string[] = [];
  const benefitText = normalize(benefits.map((b) => b.text).join(" "));
  for (const [k, v] of Object.entries(specs)) {
    const label = normalize(k);
    const value = normalize(v);
    let m: RegExpExecArray | null;
    if (label.includes("taille de roue") && (m = /\d{3}/.exec(value))) tokens.push(`wheel_size:${m[0]}`);
    if (label.includes("vitesse") && (m = /\d+/.exec(value))) tokens.push(`gears:${m[0]}`);
    if (label.includes("cadre")) {
      if (value.includes("aluminium")) tokens.push("frame:aluminium");
      if (value.includes("carbone")) tokens.push("frame:carbon");
    }
  }
  const m = /(\d{3})\s*x\s*(\d{2,3})\s*c?(?![a-z0-9])/.exec(benefitText);
  if (m) tokens.push(`wheel_size:${m[1]}`, `tire:${m[1]}x${m[2]}`, `tire_width:${m[2]}`);
  for (const b of benefits) {
    if (normalize(b.label).includes("frein")) {
      const n = normalize(b.text);
      if (n.includes("disque")) tokens.push("brake:disc");
      if (n.includes("hydraulique")) tokens.push("brake:hydraulic");
    }
  }
  return dedupe(tokens);
}

const BIKE_GROUPS: [string, RegExp][] = [
  ["suspension", /debattement|amortisseur/],
  ["brakes", /frein|brake/],
  ["drivetrain", /vitesse|transmission|cassette|plateau|derailleur|gears?|speed/],
  ["tires_wheels", /pneu|roue|rendement|jante|tire|wheel/],
  ["frame_geometry", /cadre|geometri|taille|sizes?|poids|weight|fourche|suspension|charge|legerete|position|frame/],
];
const SOCKS_GROUPS: [string, RegExp][] = [
  ["pack_quantity", /conditionnement|\blot\b|quantite/],
  ["material", /matiere|composition/],
  ["resistance", /renforc|resistance|maintien/],
  ["size", /hauteur|taille|tige|sizes?/],
  ["sporting_usage", /niveau|intensite|sport|discipline/],
  ["comfort", /irritation|confort|epaisseur|style|option|bouclette/],
];
const GROUP_RULES: Record<string, [string, RegExp][]> = { bike: BIKE_GROUPS, socks: SOCKS_GROUPS };

/** Group verified facts into type-specific sections (bike != socks). */
function specGroups(facts: ProductFacts): Record<string, string[]> {
  const items: [string, string][] = Object.entries(facts.specs);
  items.push(...facts.benefits.map((b) => [b.label, b.text] as [string, string]));
  if (facts.composition) items.push(["composition", facts.composition]);
  const labelsNorm = items.map(([label]) => normalize(label)).join(" ");
  if (facts.weight_kg !== null && !labelsNorm.includes("poids")) items.push(["weight", `${fmtG(facts.weight_kg)} kg`]);
  if (facts.sizes.length) items.push(["sizes", facts.sizes.join(", ")]);
  if (facts.disciplines.length) {
    const shown = facts.disciplines.slice(0, 6);
    const extra = facts.disciplines.length - shown.length;
    items.push(["disciplines", shown.join(", ") + (extra > 0 ? ` (+${extra})` : "")]);
  }
  const rules = GROUP_RULES[facts.product_type];
  const groups: Record<string, string[]> = {};
  for (const [label, value] of items) {
    const line = `${capitalize(label)}: ${truncate(value, MAX_VALUE_CHARS)}`;
    let key = "specifications";
    if (rules) {
      key = "other";
      for (const [group, pattern] of rules) {
        if (pattern.test(normalize(label))) {
          key = group;
          break;
        }
      }
      if (facts.product_type === "bike" && normalize(label) === "disciplines") key = "terrain";
    }
    const bucket = (groups[key] ??= []);
    if (!bucket.includes(line)) bucket.push(line);
  }
  if (facts.product_type === "bike" && facts.maintenance_advice.length) {
    groups.maintenance = facts.maintenance_advice.slice(0, 3).map((m) => truncate(m, MAX_VALUE_CHARS));
  }
  return Object.fromEntries(Object.entries(groups).filter(([, v]) => v.length));
}

function missingFields(facts: ProductFacts): string[] {
  const missing: string[] = [];
  if (facts.price.min === null) missing.push("price");
  if (!Object.keys(facts.specs).length && !Object.keys(facts.spec_groups).length && !facts.benefits.length) missing.push("specs");
  if (!facts.benefits.length) missing.push("benefits");
  if (!facts.description && !facts.catchline && !facts.primary_use) missing.push("description");
  if (!facts.maintenance_advice.length) missing.push("maintenance");
  if (!facts.sizes.length) missing.push("sizes");
  if (facts.rating.average === null) missing.push("rating");
  if (!facts.sport) missing.push("sport");
  if (facts.target_expertise === "unknown") missing.push("target_expertise");
  if (facts.product_type === "bike") {
    const pool = normalize([...Object.keys(facts.specs), ...facts.benefits.map((b) => b.label)].join(" "));
    if (!/geometri|reach|stack/.test(pool)) missing.push("frame_geometry_details");
    missing.push("workshop_availability");
  }
  return missing;
}
