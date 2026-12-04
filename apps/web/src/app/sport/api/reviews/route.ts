import type { NextRequest } from "next/server";
import { isProductId } from "../../_lib/catalogue";
import { ApiError, errorResponse, reviewsFor } from "../../_lib/service";

// GET /sport/api/reviews?product_id=: raw reviews (no reviewer identity), with count and average.
export function GET(request: NextRequest) {
  try {
    const productId = request.nextUrl.searchParams.get("product_id");
    if (productId !== null && !isProductId(productId)) throw new ApiError(404, "Product not found.");
    return Response.json(reviewsFor(productId));
  } catch (error) {
    return errorResponse(error);
  }
}
