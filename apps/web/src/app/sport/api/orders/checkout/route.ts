import { ApiError, checkout, errorResponse, parseCartItems } from "../../../_lib/service";

// POST /sport/api/orders/checkout {items}: simulated order (no payment). The browser keeps the order
// history in localStorage; nothing is written server-side (read-only serverless filesystem).
export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") throw new ApiError(422, "JSON body expected.");
    return Response.json(checkout(parseCartItems(body.items)), { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
