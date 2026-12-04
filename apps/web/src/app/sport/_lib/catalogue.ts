// Server-only catalogue access. The source JSON files (two of them are 160-220 KB) are imported
// here and only here: pages and route handlers send the client lean objects built below.
import socks from "../_data/products/chaussettes.json";
import gravel from "../_data/products/velo.json";
import hike100 from "../_data/products/chaussettes-hike100.json";
import run500 from "../_data/products/chaussettes-run500.json";
import sh500 from "../_data/products/chaussettes-sh500.json";
import viraltoClub from "../_data/products/chaussettes-viralto-club.json";
import edrAf105 from "../_data/products/route-edr-af-105.json";
import elops520 from "../_data/products/ville-elops520.json";
import riverside500 from "../_data/products/vtc-riverside500.json";
import feel700s from "../_data/products/vtt-feel700s.json";
import st530 from "../_data/products/vtt-st530.json";
import { analyzeProduct } from "./engine/facts";
import type { CatalogueItem, LeanFacts, LeanProduct, ProductFacts, Variant, X3D } from "./types";

type Raw = Record<string, unknown>;

// The two challenge files keep their API ids (socks, gravel); extra files use their file name.
const SOURCES: Record<string, Raw> = {
  socks: socks as unknown as Raw,
  gravel: gravel as unknown as Raw,
  "chaussettes-hike100": hike100 as unknown as Raw,
  "chaussettes-run500": run500 as unknown as Raw,
  "chaussettes-sh500": sh500 as unknown as Raw,
  "chaussettes-viralto-club": viraltoClub as unknown as Raw,
  "route-edr-af-105": edrAf105 as unknown as Raw,
  "ville-elops520": elops520 as unknown as Raw,
  "vtc-riverside500": riverside500 as unknown as Raw,
  "vtt-feel700s": feel700s as unknown as Raw,
  "vtt-st530": st530 as unknown as Raw,
};

export const PRODUCT_IDS = Object.keys(SOURCES);

export function isProductId(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(SOURCES, id);
}

const asObj = (v: unknown): Raw | null => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Raw) : null);
const asList = (v: unknown): Raw[] => (Array.isArray(v) ? v.map(asObj).filter((x): x is Raw => x !== null) : []);
const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);
const numOrNull = (v: unknown): number | null => {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
};
const boolOrNull = (v: unknown): boolean | null => (typeof v === "boolean" ? v : null);

const factsCache = new Map<string, ProductFacts>();

/** Facts extracted from the untouched catalogue JSON; the API product id is kept. */
export function factsFor(id: string): ProductFacts | null {
  if (!isProductId(id)) return null;
  let facts = factsCache.get(id);
  if (!facts) {
    facts = { ...analyzeProduct(SOURCES[id]), product_id: id };
    factsCache.set(id, facts);
  }
  return facts;
}

export function leanFacts(facts: ProductFacts): LeanFacts {
  return { product_id: facts.product_id, spec_groups: facts.spec_groups, benefits: facts.benefits, warranty_years: facts.warranty_years };
}

function imageUrls(source: Raw): string[] {
  const out: string[] = [];
  for (const model of asList(source.models)) {
    const images = asObj(asObj(model.medias)?.images);
    for (const img of asList(images?.product)) {
      const url = str(img.url);
      if (url && !out.includes(url)) out.push(url);
    }
  }
  return out;
}

function variantsOf(source: Raw): Variant[] {
  const variants: Variant[] = [];
  for (const model of asList(source.models)) {
    const colors = asList(model.colors);
    for (const sku of asList(model.skus)) {
      if (sku.skuId == null) continue;
      variants.push({
        variant_id: String(sku.skuId),
        label: str(sku.sizeValueLabel) ?? str(sku.webLabel) ?? str(model.webLabel),
        size: str(sku.size),
        price: numOrNull(sku.price),
        currency: str(sku.currency),
        available_online: boolOrNull(sku.availableOnline),
        sellable_online: boolOrNull(sku.sellableOnline),
        sku_available: boolOrNull(sku.isSkuAvailable),
        color_hex: str(colors[0]?.colorHexa),
      });
    }
  }
  return variants;
}

/** Product fields the page renders (name, photos, sizes, prices): no raw source JSON. */
export function leanProduct(id: string): LeanProduct | null {
  if (!isProductId(id)) return null;
  const source = SOURCES[id];
  const variants = variantsOf(source);
  const online = variants.filter((v) => v.available_online === true && v.sellable_online === true && v.price !== null);
  const prices = (online.length ? online : variants).map((v) => v.price).filter((p): p is number => p !== null);
  const currencies = new Set(variants.map((v) => v.currency).filter(Boolean));
  const reviews = asObj(source.reviews);
  return {
    id,
    name: str(source.webLabel),
    brand: str(source.brandLabel),
    price: prices.length ? Math.min(...prices) : null,
    currency: currencies.size === 1 ? [...currencies][0] : null,
    images: imageUrls(source),
    reviews: reviews ? { notation: numOrNull(reviews.notation), count: numOrNull(reviews.count) } : null,
    variants,
  };
}

/** A catalogue SKU with its live price and availability (used to price carts and orders). */
export function findVariant(productId: string, variantId: string): { product: LeanProduct; variant: Variant } | null {
  const product = leanProduct(productId);
  const variant = product?.variants.find((v) => v.variant_id === variantId);
  return product && variant ? { product, variant } : null;
}

let catalogueCache: CatalogueItem[] | null = null;

/** Lean product list for the catalogue page (type, colours, price, sources, 3D hints). */
export function catalogue(): CatalogueItem[] {
  if (catalogueCache) return catalogueCache;
  catalogueCache = PRODUCT_IDS.map((id) => {
    const source = SOURCES[id];
    const facts = factsFor(id)!;
    const colors: { label: string; hex: string }[] = [];
    for (const model of asList(source.models)) {
      for (const c of asList(model.colors)) {
        const entry = { label: String(c.colorLabel ?? ""), hex: String(c.colorHexa ?? "") };
        if (entry.label && !colors.some((x) => x.label === entry.label && x.hex === entry.hex)) colors.push(entry);
      }
    }
    const images = imageUrls(source);
    const xSource = asObj(source.x_source);
    const x3d = asObj(source.x_3d) as X3D | null;
    return {
      id,
      name: facts.name,
      brand: facts.brand,
      nature: str(source.natureLabel),
      product_type: facts.product_type,
      product_subtype: facts.product_subtype,
      price: facts.price.min,
      currency: facts.price.currency,
      colors,
      image: images[0] ?? null,
      rating: facts.rating.average,
      rating_count: facts.rating.count,
      weight_kg: facts.weight_kg,
      x3d,
      sources: asList(xSource?.sources).map((x) => ({ title: String(x.title ?? ""), url: String(x.url ?? "") })),
      caveats: Array.isArray(xSource?.caveats) ? (xSource.caveats as unknown[]).map(String) : [],
      retrieved: str(xSource?.retrieved),
      color_hex_is_approximation: Boolean(xSource?.color_hex_is_approximation),
      stock_simulated: xSource?.stock === "simulated",
      challenge_file: xSource === null,
    };
  });
  return catalogueCache;
}

export function catalogueItem(id: string): CatalogueItem | null {
  return catalogue().find((p) => p.id === id) ?? null;
}
