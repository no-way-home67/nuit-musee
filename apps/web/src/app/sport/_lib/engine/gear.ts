// suggestGear / adviseCart: what to add next, and why (port of cart_advisor/advisor.py).
// Suggestions are categories (helmet, lights...), never invented products or prices.
// The advice paragraph is the template one: this site never calls an LLM.
import type { CartAdvice, CartLine, GearSuggestion, Lang, Level, Priority, ProductFacts } from "../types";

const ORDER: Record<Priority, number> = { essential: 0, recommended: 1, optional: 2 };

// key: [fr title, en title, fr reason, en reason]
const T: Record<string, [string, string, string, string]> = {
  helmet: ["Casque", "Helmet", "La protection la plus importante à vélo. Choisissez-le à votre tour de tête.", "The most important protection on a bike. Choose it by your head size."],
  lights: ["Éclairage avant et arrière", "Front and rear lights", "Pour voir et être vu, surtout sur route et en fin de journée.", "To see and be seen, especially on roads and at dusk."],
  lock: ["Antivol", "Lock", "Pour garer le vélo en ville ou lors d'une pause.", "To park the bike in town or during a stop."],
  repair: ["Pompe et kit de réparation", "Pump and repair kit", "Indispensables pour une crevaison loin de chez soi sur les chemins.", "Essential for a puncture far from home on trails."],
  tubeless: ["Kit tubeless", "Tubeless kit", "Les pneus sont « tubeless ready » : avec un kit adapté, on roule sans chambre à air.", "The tyres are tubeless ready: with the right kit you can ride without inner tubes."],
  pads: ["Plaquettes de frein de rechange", "Spare brake pads", "Pièce d'usure des freins à disque : à choisir selon le modèle de frein indiqué dans la fiche.", "Wear part of disc brakes: choose them for the brake model given in the sheet."],
  bottle: ["Bidon et porte-bidon", "Bottle and cage", "Pour s'hydrater pendant les sorties longues.", "To drink during long rides."],
  bags: ["Sacoches de bikepacking", "Bikepacking bags", "Pour partir plusieurs jours, en restant sous la charge maximale du vélo.", "For multi-day trips, staying under the bike's maximum load."],
  gloves: ["Gants de vélo", "Cycling gloves", "Plus de confort sur les vibrations des chemins et une protection en cas de chute.", "More comfort on trail vibrations and protection in a fall."],
  court_shoes: ["Chaussures de sport de raquette", "Racket-sport shoes", "Des chaussures adaptées aux appuis latéraux complètent ces chaussettes.", "Shoes made for lateral moves go well with these socks."],
};

function factLines(facts: ProductFacts): string[] {
  const out: string[] = [];
  for (const [group, values] of Object.entries(facts.spec_groups)) if (group !== "maintenance") out.push(...values.map(String));
  out.push(...facts.benefits.map((b) => (b.label ? `${b.label}: ${b.text}` : b.text)));
  return out;
}

function find(lines: string[], pattern: string): string[] {
  const rx = new RegExp(pattern, "i");
  const out: string[] = [];
  for (const x of lines) if (rx.test(x) && !out.some((o) => o.toLowerCase() === x.toLowerCase())) out.push(x);
  return out.slice(0, 2);
}

const isBike = (f: ProductFacts) => f.product_type === "bike" || /v[ée]lo|bike/i.test(`${f.name} ${f.product_type}`);

/** Category suggestions for the given products, most important first (deduplicated). */
export function suggestGear(products: ProductFacts[], level: Level, language: Lang, interests: string[]): GearSuggestion[] {
  const en = language === "en";
  const wantsTrip = interests.some((i) => /aventur|adventure|bikepack|voyage|travel|long/i.test(i));
  const seen = new Map<string, GearSuggestion>();
  const add = (key: string, priority: Priority, product: ProductFacts, grounded: string[] = []) => {
    if (seen.has(key)) return;
    const [frT, enT, frR, enR] = T[key];
    seen.set(key, { id: key, title: en ? enT : frT, reason: en ? enR : frR, priority, for_product: product.product_id, grounded_on: grounded });
  };
  for (const f of products) {
    const lines = factLines(f);
    if (isBike(f)) {
      add("helmet", "essential", f);
      if (!find(lines, "eclairage|éclairage|dynamo|lights?\\b").length) add("lights", "essential", f);
      const trails = find(lines, "gravel|vtt|chemin|mountain|trail");
      add("repair", trails.length ? "recommended" : "optional", f, trails);
      const tubeless = find(lines, "tubeless");
      if (tubeless.length) add("tubeless", level !== "amateur" ? "recommended" : "optional", f, tubeless);
      add("lock", "recommended", f);
      const disc = find(lines, "frein.*disque|disc brake");
      if (disc.length) add("pads", level === "amateur" ? "optional" : "recommended", f, disc);
      add("bottle", "optional", f, find(lines, "cyclotourisme|gravel|touring"));
      add("gloves", "optional", f, trails);
      const load = find(lines, "charge maximale|capacité de chargement|max(imum)? load");
      if (load.length && (wantsTrip || level === "professional")) add("bags", "optional", f, load);
    } else if (/chaussette|sock/i.test(`${f.name} ${f.product_type}`)) {
      const racket = find(lines, "tennis|badminton|padel|squash|raquette|racket");
      if (racket.length) add("court_shoes", "optional", f, racket);
    }
  }
  let result = [...seen.values()].sort((a, b) => ORDER[a.priority] - ORDER[b.priority]);
  if (level === "amateur") {
    const kept = result.filter((s) => s.priority !== "optional");
    result = kept.length ? kept : result.slice(0, 3);
  }
  return result;
}

/** Totals of the (already priced) cart + what to add next. */
export function adviseCart(
  lines: CartLine[],
  subtotal: string,
  currency: string | null,
  factsById: Map<string, ProductFacts>,
  level: Level,
  language: Lang,
  interests: string[],
): CartAdvice {
  const warnings: string[] = [];
  const inCart: ProductFacts[] = [];
  let count = 0;
  for (const line of lines) {
    count += line.quantity;
    const f = factsById.get(line.product_id);
    if (!f) warnings.push(`unknown product in cart: ${line.product_id}`);
    else if (!inCart.includes(f)) inCart.push(f);
  }
  const suggestions = suggestGear(inCart, level, language, interests);
  let advice: string;
  if (!inCart.length) {
    advice = language === "en" ? "Your cart is empty." : "Votre panier est vide.";
  } else {
    const names = inCart.map((p) => p.name).join(", ");
    const essentials = suggestions.filter((s) => s.priority === "essential").map((s) => s.title.toLowerCase());
    advice =
      language === "en"
        ? `Your cart: ${names}.` + (essentials.length ? ` Before your first ride, think about: ${essentials.join(", ")}.` : "")
        : `Votre panier : ${names}.` + (essentials.length ? ` Avant la première sortie, pensez à : ${essentials.join(", ")}.` : "");
  }
  return {
    items_count: count,
    subtotal,
    currency,
    products: inCart.map((f) => f.product_id),
    suggestions,
    advice,
    advice_source: "template",
    warnings,
  };
}
