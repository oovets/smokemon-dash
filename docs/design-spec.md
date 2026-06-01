# Smokemon Hub Dashboard — Design Spec (v1)

Status: Approved (design). Implementation plan: `docs/implementation-plan.md`.

## 1. Goal / Intent

Provide an **additive, optional "premium" web dashboard** for the smokemon hub
that delivers a modern, live-updating visualization layer **without changing the
hub** and **without adding any footprint to the edge nodes**.

- The low-footprint constraint applies to **nodes only**. The hub box may run a
  Node.js process.
- The existing embedded stdlib HTML/JS dashboard served by the hub stays exactly
  as-is. This new dashboard co-exists with it; nothing is removed or modified in
  the `smokemon` repo.
- v1 scope is deliberately narrow: the **Fleet overview**, presented in two
  visual modes — **Ops** (pragmatic) and **Network** (network-first).

## 2. Architecture & Data Flow

```
+---------+   SSE (per-panel events)   +--------------------------+   internal poll   +----------------+
| Browser | <------------------------- | Next.js app (Node)       | ----------------> | smokemon hub   |
| (React) | -------------------------> | on the hub box           |  GET /api/* JSON  | (Python stdlib)|
+---------+    HTTP (page, /events)    | BFF: poller+broadcaster   | <---------------- | ThreadingHTTP  |
                                       +--------------------------+                   +----------------+
```

- **BFF (Backend-For-Frontend)** pattern. The Next.js server runs on the same box
  as the hub and talks to it over loopback (`http://127.0.0.1:8765` by default,
  configurable via `SMOKEMON_HUB_API`). This avoids CORS and keeps the hub's
  read-only JSON API untouched.
- A **single internal poll** per data source (regardless of how many browsers are
  connected) is fanned out to all connected browsers via **SSE**. The hub never
  sees per-client load; it sees one Node client.
- **Per-panel SSE event types** (not one combined snapshot): each panel/source has
  its own named event with its own polling cadence and change-detection, so a
  quiet panel emits zero traffic.

## 3. v1 Scope & Views

Single page: **Fleet overview**, with a view-mode toggle:

- **Ops**: KPI row (state counts), node table with per-row mini sparkline,
  ingest-rate area chart, loss/rtt/bandwidth heatmap.
- **Network**: a hub-and-spoke topology emphasizing state at a glance, sharing the
  same underlying live data.

Both modes are driven by the same SSE streams; switching modes is a client-only UI
state change (Zustand), no refetch.

## 4. Tech Stack

In:
- Next.js 15 (App Router), React 19, TypeScript (strict).
- Tailwind CSS 4.
- **visx** as the single, universal charting/graphing library.
- TanStack Query (client cache + background sync, bridged to SSE).
- Zustand (global UI state: view mode, heatmap metric).
- Zod (runtime validation of all hub responses at the BFF trust boundary AND on
  the client side of the SSE stream).

Out (v1):
- PostgreSQL + Drizzle ORM — excluded; the hub's SQLite + JSON API is the only
  data source; the dashboard is stateless.
- Vercel AI SDK — deferred to a later phase.
- Recharts / Tremor — rejected in favor of a single visx layer.

## 5. SSE Event Model

The Next.js server holds one `Poller` and one `Broadcaster` (module singletons).

- The `Poller` iterates a declarative `SOURCES` list. Each source = `{ event,
  path, intervalMs, schema }`. Each source polls independently at its cadence,
  validates with its Zod schema, and emits **only when the JSON value changes**.
- Named events (v1): `fleet-status` (5s), `ingest-rate` (5s), `spark` (15s),
  `nodes-detail` (15s), and `heatmap-loss` / `heatmap-rtt` / `heatmap-bw` (30s
  each). Plus a `hub-status` event emitted on up/down transitions.
- `hub-status` is driven by the **primary** source only (`fleet-status`, the 5s
  liveness probe), so a single flaky secondary endpoint does not flap the banner.
- The `Broadcaster` fans each emitted event to all connected SSE clients and
  replays the last known value per event to a newly connected client (instant
  first paint). Fan-out is bounded (max 50 clients; slow/erroring sinks are
  dropped rather than buffered unboundedly).
- `GET /events` creates a `ReadableStream`, registers the client with the
  broadcaster, replays last-values, writes `event:`/`data:` frames + heartbeats,
  and cleans up on disconnect. `runtime = "nodejs"`, `dynamic = "force-dynamic"`.

## 6. Client Data Layer

- A single `EventSource` connection to `/events`, mounted once high in the tree.
- Each named SSE event is re-validated with its Zod schema and written into a
  TanStack Query cache key. Components read via typed hooks; the SSE bridge is the
  only writer.
- The `spark` payload is the hub's real wrapper shape `{ spark: { node: number[] }}`;
  `useSpark()` unwraps `.spark` for consumers.
- Zustand holds view mode + heatmap metric.

## 7. Error Handling

- Trust boundary is the BFF: every hub response is Zod-validated; inbound SSE
  frames are re-validated on the client. A validation failure or non-200/timeout
  is a soft failure for that source.
- The primary-source poll flips `hub-status` to `down`; the UI shows a persistent,
  accessible hub banner and panels retain last-known data (stale-marked) rather
  than blanking.
- Per-request bounded timeout (4s) so a hung hub fails fast.

## 8. Testing

- Unit (Vitest): Zod schemas vs **real captured fixtures**; hub client; sources;
  poller (change-diff, primary-driven hub-status, replay) with injected fake
  timers + fake fetcher; broadcaster fan-out + replay + bounded cap; client store +
  SSE bridge.
- e2e (Playwright): boot the app against a **stub hub** serving the real captured
  fixtures; assert KPIs/nodes/heatmap render (126 real nodes) and that an SSE-driven
  state change reaches the DOM live.
- Hard rule: **no dummy/sample data** in app code — fixtures are real hub responses;
  the only synthetic element is the e2e stub's test-only state-flip control route.

## 9. Out of Scope / Future Phases

- Authentication / multi-tenant; historical drill-down; additional panels (risks,
  services, ports, logs) — appended later as one `SOURCES` entry + one panel each;
  AI summaries; persistence (Postgres/Drizzle).

## 10. Repository

The dashboard lives in a **separate repository** (`smokemon-dashboard`). The
`smokemon` repo is not modified by this work (read-only reference + fixture capture
against a local hub only).
