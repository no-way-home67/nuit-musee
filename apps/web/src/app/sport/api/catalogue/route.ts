import { catalogue } from "../../_lib/catalogue";

// GET /sport/api/catalogue: product summaries (no request data, so it can be prerendered).
export function GET() {
  return Response.json(catalogue());
}
