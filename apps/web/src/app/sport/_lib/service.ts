// Server-side services used by the pages and the /sport/api route handlers (port of services/ai.py,
// services/carts.py and services/orders.py). Stateless: nothing is written to disk (Vercel is read-only);
// carts and orders live in the visitor's browser and are re-priced here from the catalogue.
import aiCache from "../_data/ai_cache.json";
import reviewDocs from "../_data/reviews.json";
import reviewers from "../_data/reviewers.json";
import { factsFor, findVariant } from "./catalogue";
import { templateDescription } from "./engine/description";
import { adviseCart, suggestGear } from "./engine/gear";
import { levelFromProfile, parseLevel, profileInterests, suggestLevel } from "./engine/level";
import { selectRelevantReviews } from "./engine/reviews";
import { cleanLine, normalize } from "./engine/text";
import { canonicalSport } from "./engine/vocab";
import type {
  AdaptiveDescription,
  CartAdvice,
  CartItemRef,
  CartLine,
  ExperienceLevel,
  GearSuggestion,
  Lang,
  Order,
  PricedCart,
  ProductFacts,
  ProductPage,
  ReviewItem,
  VisitorProfile,
} from "./types";

type ReviewDoc = { id: string; product_id: string; user_id: string; rating: number; title: string | null; body: string; created_at: string | null };
type Reviewer = { experience_level: string | null; sport: string | null; interests: string[] };

const CACHE = aiCache as unknown as Record<string, AdaptiveDescription>;
const REVIEWS = reviewDocs as ReviewDoc[];
const REVIEWERS = reviewers as Record<string, Reviewer>;
// The review set is a frozen snapshot: recency is measured from its newest review instead of the clock,
// so a page is deterministic and can be prerendered (cacheComponents forbids Date.now() there).
const REVIEWS_AS_OF = REVIEWS.reduce((max, r) => {
  const t = r.created_at ? Date.parse(r.created_at) : NaN;
  return Number.isFinite(t) && t > max ? t : max;
}, 0);

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

// ------------------------------------------------------------------ input parsing
const EXPERIENCE: ExperienceLevel[] = ["beginner", "intermediate", "expert"];
const WORD = /^[\p{L}0-9 _-]{1,40}$/u;

function cleanWords(values: unknown, max = 12): string[] {
  const list = Array.isArray(values) ? values : typeof values === "string" ? values.split(",") : [];
  return [...new Set(list.map((v) => String(v).trim().toLowerCase()).filter((v) => WORD.test(v)))].slice(0, max);
}

export function parseLang(value: unknown): Lang {
  return value === "en" ? "en" : "fr";
}

/** Visitor profile sent by the browser (query string or JSON body). Anything unknown is dropped. */
export function parseProfile(input: Record<string, unknown> | URLSearchParams | null | undefined): VisitorProfile | null {
  if (!input) return null;
  const get = (k: string): unknown => (input instanceof URLSearchParams ? input.get(k) : input[k]);
  const level = get("experience_level") ?? get("level");
  const experience = EXPERIENCE.includes(level as ExperienceLevel) ? (level as ExperienceLevel) : null;
  const sportRaw = get("sport");
  const sport = typeof sportRaw === "string" && WORD.test(sportRaw) ? sportRaw.toLowerCase() : null;
  const goals = cleanWords(get("goals"));
  const interests = cleanWords(get("interests"));
  if (!experience && !sport && !goals.length && !interests.length) return null;
  return { experience_level: experience, sport, goals, interests };
}

// ------------------------------------------------------------------ AI page
function reviewItems(productId: string): ReviewItem[] {
  const items: ReviewItem[] = [];
  const seen = new Set<string>();
  for (const doc of REVIEWS) {
    if (doc.product_id !== productId || seen.has(doc.id)) continue;
    const text = cleanLine(doc.body);
    if (!text || !(doc.rating >= 1 && doc.rating <= 5)) continue;
    seen.add(doc.id);
    const who = REVIEWERS[doc.user_id];
    const interests = who ? [...(who.interests ?? []), who.sport].filter((x): x is string => Boolean(x)).map((x) => normalize(x)) : [];
    items.push({
      review_id: doc.id,
      product_id: doc.product_id,
      rating: doc.rating,
      text,
      title: doc.title || null,
      date: doc.created_at,
      helpful_count: 0,
      verified_purchase: false,
      reviewer_sport: interests.map((i) => canonicalSport(i)).find(Boolean) ?? null,
      reviewer_level: who ? parseLevel(who.experience_level) : null,
    });
  }
  return items;
}

/** Level choice: profile level -> rules (profile goals) -> accessible default.
 *  Description: LLM text pre-generated in ai_cache.json when it exists for (product, level, language),
 *  otherwise the deterministic template, so every product works without an LLM key. */
export function productPage(productId: string, profile: VisitorProfile | null, language: Lang): ProductPage {
  const facts = factsFor(productId);
  if (!facts) throw new ApiError(404, "Product not found.");
  const level = suggestLevel(profile);
  const cached = CACHE[`description:${productId}:${level.level}:${language}`];
  const base = cached ? { ...cached } : templateDescription(facts, level.level, language);
  const description: AdaptiveDescription = { ...base, expertise_level_assumed: level.assumed };
  const reviews = selectRelevantReviews(facts, reviewItems(productId), profileInterests(profile), levelFromProfile(profile), language, REVIEWS_AS_OF);
  return { product_id: productId, level, description, reviews, from_cache: Boolean(cached) };
}

function interestsOf(profile: VisitorProfile | null): string[] {
  return profile ? [...profile.goals, ...profile.interests, ...(profile.sport ? [profile.sport] : [])] : [];
}

export function productSuggestions(productId: string, profile: VisitorProfile | null, language: Lang): GearSuggestion[] {
  const facts = factsFor(productId);
  if (!facts) throw new ApiError(404, "Product not found.");
  return suggestGear([facts], suggestLevel(profile).level, language, interestsOf(profile));
}

// ------------------------------------------------------------------ cart & orders
const cents = (value: number) => Math.round(value * 100);
const money = (c: number) => (c / 100).toFixed(2);

/** Parses the cart sent by the browser; quantities 1-99, at most 50 lines. */
export function parseCartItems(value: unknown): CartItemRef[] {
  if (!Array.isArray(value)) throw new ApiError(422, "items must be a list.");
  if (value.length > 50) throw new ApiError(422, "Too many cart lines.");
  return value.map((raw) => {
    const r = (raw ?? {}) as Record<string, unknown>;
    const quantity = Number(r.quantity);
    if (typeof r.product_id !== "string" || typeof r.variant_id !== "string" || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      throw new ApiError(422, "Invalid cart line.");
    }
    const itemId = typeof r.item_id === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(r.item_id) ? r.item_id : `${r.product_id}:${r.variant_id}`;
    return { item_id: itemId, product_id: r.product_id, variant_id: r.variant_id, quantity };
  });
}

/** Prices every line from the catalogue (client prices are never trusted). */
export function priceCart(items: CartItemRef[], requireSellable = false): PricedCart {
  const lines: CartLine[] = [];
  let subtotal = 0;
  let currency: string | null = null;
  for (const item of items) {
    const found = findVariant(item.product_id, item.variant_id);
    if (!found) throw new ApiError(404, "Product variant not found.");
    const { product, variant } = found;
    if (!variant.currency || variant.price === null) throw new ApiError(409, "The catalog price for this variant is unavailable.");
    if (requireSellable && (variant.sellable_online === false || variant.available_online === false)) {
      throw new ApiError(409, "This product variant is not available online.");
    }
    if (currency !== null && currency !== variant.currency) throw new ApiError(409, "A cart cannot contain products in different currencies.");
    currency = variant.currency;
    const unit = cents(variant.price);
    subtotal += unit * item.quantity;
    lines.push({
      item_id: item.item_id,
      product_id: item.product_id,
      product_name: product.name ?? item.product_id,
      variant_id: item.variant_id,
      variant_label: variant.label,
      quantity: item.quantity,
      unit_price: money(unit),
      line_total: money(unit * item.quantity),
      currency: variant.currency,
    });
  }
  return { status: "active", items: lines, subtotal: money(subtotal), currency };
}

/** Same checks as the source's add-to-cart: the variant must exist, be sellable online and have a price. */
export function checkAddable(productId: string, variantId: string): void {
  const found = findVariant(productId, variantId);
  if (!found) throw new ApiError(404, "Product variant not found.");
  const { variant } = found;
  if (variant.sellable_online === false || variant.available_online === false) throw new ApiError(409, "This product variant is not available online.");
  if (variant.price === null || variant.price <= 0) throw new ApiError(409, "The catalog price for this variant is invalid.");
}

export function cartAdvice(cart: PricedCart, profile: VisitorProfile | null, language: Lang): CartAdvice {
  const factsById = new Map<string, ProductFacts>();
  for (const line of cart.items) {
    const f = factsFor(line.product_id);
    if (f) factsById.set(line.product_id, f);
  }
  return adviseCart(cart.items, cart.subtotal, cart.currency, factsById, suggestLevel(profile).level, language, interestsOf(profile));
}

/** Simulated checkout: snapshot of catalogue names and prices. No payment, nothing stored server-side. */
export function checkout(items: CartItemRef[]): Order {
  if (!items.length) throw new ApiError(409, "Cannot check out an empty cart.");
  const cart = priceCart(items, true);
  if (!cart.currency) throw new ApiError(409, "Cannot check out an empty cart.");
  const id = crypto.randomUUID().replace(/-/g, "");
  return {
    id,
    order_number: `DS-${crypto.randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`,
    status: "confirmed",
    simulated: true,
    items: cart.items.map(({ item_id: _ignored, ...line }) => line),
    subtotal: cart.subtotal,
    total: cart.subtotal,
    currency: cart.currency,
    created_at: new Date().toISOString(),
  };
}

export function reviewsFor(productId: string | null): { items: ReviewItem[]; total: number; average_rating: number | null } {
  const ids = productId ? [productId] : [...new Set(REVIEWS.map((r) => r.product_id))];
  const items = ids.flatMap((id) => reviewItems(id));
  const average = items.length ? Math.round((items.reduce((t, r) => t + r.rating, 0) / items.length) * 100) / 100 : null;
  return { items, total: items.length, average_rating: average };
}

export function errorResponse(error: unknown): Response {
  if (error instanceof ApiError) return Response.json({ detail: error.message }, { status: error.status });
  return Response.json({ detail: "Internal error." }, { status: 500 });
}
