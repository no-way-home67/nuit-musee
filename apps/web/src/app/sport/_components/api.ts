// Thin client for the /sport/api route handlers.
import type { CartAdvice, CartItemRef, GearSuggestion, Lang, Order, PricedCart, ProductPage, VisitorProfile } from "../_lib/types";
import { profileQuery } from "./personas";

export class HttpError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`/sport/api${path}`, { ...init, headers: { Accept: "application/json", ...(init.headers || {}) } });
  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const body = await response.json();
      if (body && typeof body.detail === "string") detail = body.detail;
    } catch {
      /* non-JSON error body */
    }
    throw new HttpError(detail, response.status);
  }
  return (await response.json()) as T;
}

const post = (body: unknown): RequestInit => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export function getAiPage(productId: string, profile: VisitorProfile | null, language: Lang): Promise<ProductPage> {
  return request(`/products/${encodeURIComponent(productId)}/page?${profileQuery(profile, language)}`);
}

export function getProductSuggestions(productId: string, profile: VisitorProfile | null, language: Lang): Promise<GearSuggestion[]> {
  return request(`/products/${encodeURIComponent(productId)}/suggestions?${profileQuery(profile, language)}`);
}

/** Prices the cart from the catalogue (optionally checking a line about to be added) and returns the AI advice. */
export function priceCart(
  items: CartItemRef[],
  profile: VisitorProfile | null,
  language: Lang,
  add?: { product_id: string; variant_id: string },
): Promise<{ cart: PricedCart; advice: CartAdvice }> {
  return request("/cart", post({ items, profile, language, add }));
}

export function checkout(items: CartItemRef[]): Promise<Order> {
  return request("/orders/checkout", post({ items }));
}
