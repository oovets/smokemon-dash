import "server-only";
import { Poller, type Fetcher } from "./poller";
import { Broadcaster, type EventName } from "./broadcaster";
import { SOURCES, type Source } from "./sources";
import { fetchHub } from "@/lib/hub/client";

export interface Runtime {
  poller: Poller;
  broadcaster: Broadcaster;
}

// Real fetcher: each source fetched via the bounded, validating hub client.
export const hubFetcher: Fetcher = (source: Source) => fetchHub(source.path, source.schema);

let _runtime: Runtime | null = null;

// getRuntime lazily builds + starts the singleton (idempotent). maxClients/sources/fetcher
// are injectable for tests; production uses defaults (SOURCES + hubFetcher).
export function getRuntime(opts?: {
  sources?: Source[];
  fetcher?: Fetcher;
  maxClients?: number;
}): Runtime {
  if (_runtime) return _runtime;
  const broadcaster = new Broadcaster({ maxClients: opts?.maxClients });
  const poller = new Poller(
    opts?.sources ?? SOURCES,
    opts?.fetcher ?? hubFetcher,
    // The poller's emit signature is widened to `string`, but it only ever emits
    // a SourceName or "hub-status" -- exactly the broadcaster's EventName union.
    // A narrowing cast bridges the two without `any`/`never`.
    (event, data) => broadcaster.broadcast(event as EventName, data),
    // fleet-status (5s liveness probe) is the sole driver of hub-status so a flaky
    // secondary endpoint cannot flap the connectivity banner.
    { primaryEvent: "fleet-status" },
  );
  poller.start();
  _runtime = { poller, broadcaster };
  return _runtime;
}

// test-only reset
export function __resetRuntimeForTests(): void {
  _runtime?.poller.stop();
  _runtime = null;
}
