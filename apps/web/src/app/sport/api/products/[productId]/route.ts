import { leanProduct } from "../../../_lib/catalogue";
import { ApiError, errorResponse } from "../../../_lib/service";

// GET /sport/api/products/:id: name, images, rating and priced variants.
export async function GET(_request: Request, ctx: RouteContext<"/sport/api/products/[productId]">) {
  try {
    const { productId } = await ctx.params;
    const product = leanProduct(productId);
    if (!product) throw new ApiError(404, "Product not found.");
    return Response.json(product);
  } catch (error) {
    return errorResponse(error);
  }
}
