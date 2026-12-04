import type { NextRequest } from "next/server";
import { errorResponse, parseLang, parseProfile, productPage } from "../../../../_lib/service";

// GET /sport/api/products/:id/page?experience_level=&sport=&goals=&interests=&language=
// The adaptive page: level (profile -> rules -> accessible default), cached AI text or template, reviews.
export async function GET(request: NextRequest, ctx: RouteContext<"/sport/api/products/[productId]/page">) {
  try {
    const { productId } = await ctx.params;
    const query = request.nextUrl.searchParams;
    return Response.json(productPage(productId, parseProfile(query), parseLang(query.get("language"))));
  } catch (error) {
    return errorResponse(error);
  }
}
