import { ApiError, cartAdvice, checkAddable, errorResponse, parseCartItems, parseLang, parseProfile, priceCart } from "../../_lib/service";

// POST /sport/api/cart {items, profile, language, add?}
// The cart itself lives in the browser (localStorage, prototype); the server only prices it from the
// catalogue, checks a line about to be added, and returns the cart advice. Nothing is stored.
export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") throw new ApiError(422, "JSON body expected.");
    const items = parseCartItems(body.items ?? []);
    const add = body.add as Record<string, unknown> | undefined | null;
    if (add) {
      if (typeof add.product_id !== "string" || typeof add.variant_id !== "string") throw new ApiError(422, "Invalid cart line.");
      checkAddable(add.product_id, add.variant_id);
    }
    const profile = body.profile && typeof body.profile === "object" ? parseProfile(body.profile as Record<string, unknown>) : null;
    const cart = priceCart(items);
    return Response.json({ cart, advice: cartAdvice(cart, profile, parseLang(body.language)) });
  } catch (error) {
    return errorResponse(error);
  }
}
