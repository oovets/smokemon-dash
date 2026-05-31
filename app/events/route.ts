import { getRuntime } from "@/lib/stream/runtime";
import { sseFrame, sseComment } from "@/lib/stream/frame";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HEARTBEAT_MS = 15_000;

export async function GET(request: Request): Promise<Response> {
  const { broadcaster } = getRuntime();

  // Explicit 503 when the shared hub is already at its client cap. This is the
  // primary cap path; the close-stream fallback inside `start` covers the narrow
  // race between this check and the actual addClient.
  if (broadcaster.isFull()) {
    return new Response("hub at capacity\n", {
      status: 503,
      headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" },
    });
  }

  const encoder = new TextEncoder();
  let unsub: (() => void) | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;

  const cleanup = () => {
    if (heartbeat) {
      clearInterval(heartbeat);
      heartbeat = null;
    }
    unsub?.();
    unsub = null;
  };

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      // addClient also replays the broadcaster's last-known values to this sink
      // (Broadcaster.addClient iterates `this.last`), giving instant first paint
      // without any manual replay here.
      const sink = (event: string, data: unknown) => {
        try {
          controller.enqueue(encoder.encode(sseFrame(event, data)));
        } catch {
          /* controller closed; cancel/abort handles removal */
        }
      };

      unsub = broadcaster.addClient(sink);
      if (!unsub) {
        // Lost the cap race after the isFull() check above. Stream is already
        // committed with a 200, so close it gracefully with a comment.
        controller.enqueue(encoder.encode(sseComment("hub at capacity")));
        controller.close();
        return;
      }

      controller.enqueue(encoder.encode(sseComment("connected")));
      heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(sseComment("hb")));
        } catch {
          // Controller is errored/closed without a cancel/abort having fired.
          // Self-terminate so the timer can't keep spinning indefinitely.
          cleanup();
        }
      }, HEARTBEAT_MS);
    },
    cancel() {
      cleanup();
    },
  });

  request.signal.addEventListener("abort", cleanup);

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
