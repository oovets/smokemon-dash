# Smokemon Hub Dashboard — Implementation Plan

Design: `docs/design-spec.md`. Built in this separate repo via subagent-driven TDD
with two-stage review (spec-compliance + code-quality) on tasks with real logic.

## Hub API Contract (real shapes, captured from a live hub)

Base URL: `SMOKEMON_HUB_API` (default `http://127.0.0.1:8765`). All read-only GET.

- `GET /api/fleet-status` -> `{ now, stale_after_s, counts:{healthy,warn,down,stale},
  nodes:[{ node, state(healthy|warn|down|stale), rtt_ms, loss_pct, cpu, mem, temp,
  age_s }] }` (gauges nullable).
- `GET /api/nodes-detail?hours=24` -> `{ now, hours, nodes:[ ...FleetNode + state(str),
  uptime_pct, rtt_ms_24h, outage_pct, rows_per_day, wire_bytes_per_day,
  smoke_cpu_pct, smoke_rss_mb, cost_per_day, svc:{...} ] }`.
- `GET /api/heatmap?metric=loss|rtt|bw` -> `{ metric, hours:number[],
  nodes:{ [node]: (number|null)[] } }`.
- `GET /api/ingest-rate` -> `{ now, window_s, rate_window_s, bucket_s, buckets,
  bytes_per_s, rows_per_s, series_bytes:number[], total_wire_bytes, total_raw_bytes,
  total_rows, posts, last_ts }`.
- `GET /api/spark?hours=2` -> **wrapper** `{ spark: { [node]: (number|null)[] } }`
  (confirmed in `smokemon/hub.py`).

Fixtures (`lib/hub/__fixtures__/`) were captured from `lab-hub.db` via a read-only
`sqlite3 .recover` copy (the live file is corrupted). 126 real nodes; recovered data
predates `now`, so nodes read as `stale` and `spark`/`ingest-rate` are the real
empty/idle shapes. No fabricated values.

## SSE Source Table

| event         | path                       | intervalMs | schema       |
|---------------|----------------------------|-----------:|--------------|
| fleet-status  | /api/fleet-status          |      5000  | FleetStatus  |
| ingest-rate   | /api/ingest-rate           |      5000  | IngestRate   |
| spark         | /api/spark?hours=2         |     15000  | Spark        |
| nodes-detail  | /api/nodes-detail?hours=24 |     15000  | NodesDetail  |
| heatmap-loss  | /api/heatmap?metric=loss   |     30000  | Heatmap      |
| heatmap-rtt   | /api/heatmap?metric=rtt    |     30000  | Heatmap      |
| heatmap-bw    | /api/heatmap?metric=bw     |     30000  | Heatmap      |

Plus `hub-status` (`{status:"up"|"down", ts}`) emitted on transition only, driven by
the primary source (`fleet-status`).

## Tasks (all complete)

- **Task 0** — Scaffold (Next 15, React 19, TS strict, Tailwind 4, Vitest jsdom,
  Playwright, zod/zustand/@tanstack-query/visx). `c5b64ac`.
- **Task 1** — Hub Zod schemas + types (`lib/hub/schemas.ts`, `types.ts`) validated
  against real fixtures. `Spark` is the `{spark:{...}}` wrapper; `NodesDetailNode.state`
  inherits `NodeState`; `svc` intentionally tolerant. `d2800d2`, `56cd929`.
- **Task 2** — `lib/hub/client.ts`: `server-only`, `fetchHub` with AbortController
  timeout (4s) + Zod validation + `HubError`. `f523ea2`.
- **Task 3** — `lib/stream/sources.ts`: declarative `SOURCES`. `f17059f`.
- **Task 4** — `lib/stream/poller.ts`: injected `Poller` (sources/fetcher/emit),
  immediate first poll + per-source interval, JSON change-diff, primary-driven
  hub-status transitions, replayable `lastValues()`, emit-after-stop guard.
  `0587378`, `b9acc45`, `402c1e1`.
- **Task 5** — `lib/stream/broadcaster.ts`: bounded fan-out (cap 50), per-event
  replay-on-add, drop-on-error, `isFull()`. `9b8ca00`.
- **Task 6** — `lib/stream/runtime.ts` (lazy singleton wiring `hubFetcher`+SOURCES
  into Poller->Broadcaster) + `app/events/route.ts` (Node SSE, heartbeat, cleanup,
  503-on-cap) + `lib/stream/frame.ts`. `40e4f02`, `4b0c061`.
- **Task 7** — `lib/state/`: Zustand UI store, event->schema map, single-EventSource
  bridge (`applyEvent`), typed read hooks (spark unwrapped). QueryClientProvider.
  `353e701`.
- **Task 7.5** — Stream all 3 heatmap metrics so the metric toggle is functional.
  `5b229cc`.
- **Task 8** — `components/fleet/`: visx KPI row, ingest area chart, node table +
  per-row sparkline, heatmap + metric selector, network radial view; shared
  state/format/primitives; honest loading/empty/stale; a11y (state not color-only).
  `7f2d763`, `d83ab55`.
- **Task 9** — `app/page.tsx` + `FleetDashboard` + `HubBanner` + ops/network toggle;
  dark responsive shell. Screenshot-verified. `7bf0fdb`.
- **Task 10** — README + `.env.example` + `next.config.ts` (`outputFileTracingRoot`).
  `d386ca3`.
- **Task 11** — Playwright e2e against a stdlib stub hub serving the real fixtures +
  a test-only state-flip to assert live SSE updates; populated screenshots.
  `ebfdc02`.
- **Final review** — SHIP. Fixed hub-status partial-failure flapping (primary-driven)
  + removed dead accessors. `402c1e1`.

## Gates (final)
- 54 unit tests pass, `tsc --noEmit` clean, eslint clean (no `any`), `pnpm build` ok,
  Playwright e2e passes (real fixtures, 126 nodes, verified live update).

## Notes / future follow-ups
- Poller runs continuously once the first browser connects (intentional; one shared
  loopback loop; never stops). 
- Captured heatmap fixture has only the `loss` metric; the stub returns the real
  shape for rtt/bw too.
- Multi-lockfile workspace-root warning silenced via `outputFileTracingRoot`.
