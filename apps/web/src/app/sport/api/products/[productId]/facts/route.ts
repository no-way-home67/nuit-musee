import { factsFor } from "../../../../_lib/catalogue";
import { ApiError, errorResponse } from "../../../../_lib/service";

// GET /sport/api/products/:id/facts: everything the analyzer extracted from the catalogue entry.
export async function GET(_request: Request, ctx: RouteContext<"/sport/api/products/[productId]/facts">) {
  try {
    const { productId } = await ctx.params;
    const facts = factsFor(productId);
    if (!facts) throw new ApiError(404, "Product not found.");
    return Response.json(facts);
  } catch (error) {
    return errorResponse(error);
  }
}
