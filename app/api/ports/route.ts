import { fetchHub, HubError } from "@/lib/hub/client";
import { Ports } from "@/lib/hub/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// On-demand single-node ports proxy. The hub's /api/ports REQUIRES a node param (it returns
// {"error":"node required"} without one), so this is never a streamed source - the drawer hits
// it only for the node it is showing. We reuse the validating hub client (fetchHub applies its
// 4s timeout + Zod parse), so this adds no new footprint beyond one bounded request per open.
function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

export async function GET(request: Request): Promise<Response> {
  const node = new URL(request.url).searchParams.get("node");
  if (!node) {
    // Mirror the hub's own contract for the missing-param case, but as a 400 (bad request)
    // since the omission is the caller's fault, not a hub failure.
    return jsonResponse({ error: "node required" }, 400);
  }

  try {
    const data = await fetchHub(`/api/ports?node=${encodeURIComponent(node)}`, Ports);
    return jsonResponse(data, 200);
  } catch (e) {
    // The hub was unreachable, timed out, or returned an unparseable body. Surface a 502 so the
    // client hook can show an inline error while the rest of the drawer stays usable.
    if (e instanceof HubError) {
      return jsonResponse({ error: "hub ports unavailable" }, 502);
    }
    return jsonResponse({ error: "unexpected error" }, 500);
  }
}
