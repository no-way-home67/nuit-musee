import type { NextRequest } from "next/server";
import { errorResponse, parseLang, parseProfile, productSuggestions } from "../../../../_lib/service";

// GET /sport/api/products/:id/suggestions: complementary gear for this product and profile.
export async function GET(request: NextRequest, ctx: RouteContext<"/sport/api/products/[productId]/suggestions">) {
  try {
    const { productId } = await ctx.params;
    const query = request.nextUrl.searchParams;
    return Response.json(productSuggestions(productId, parseProfile(query), parseLang(query.get("language"))));
  } catch (error) {
    return errorResponse(error);
  }
}
