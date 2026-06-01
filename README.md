# smokemon-dashboard

An optional, additive "premium" web dashboard for the [smokemon](https://github.com/) hub.

It does **not** replace the hub's built-in stdlib dashboard — it runs alongside
it and reads from the same hub. It adds **zero footprint to edge nodes**:
smokemon's low-footprint constraint is node-side only, and this dashboard never
talks to nodes. It only reads the hub's existing JSON API.

This is a **separate repository** from the Python hub. The hub is not modified
in any way to support this dashboard.

## Architecture (backend-for-frontend)

A single Next.js (Node) process runs on the hub box. Inside it, one internal
poller hits the hub's read-only JSON API over loopback, diffs each response,
and fans changes out to connected browsers as per-panel Server-Sent Events on
`/events`. The hub is never modified and sees exactly **one** client regardless
of how many browsers are connected.

```
                          hub box
  ┌──────────────────────────────────────────────────────────┐
  │                                                            │
  │   smokemon hub            smokemon-dashboard (Next.js)     │
  │   ┌─────────────┐         ┌──────────────────────────┐    │
  │   │ read-only   │  HTTP   │  poller ──► broadcaster   │    │
  │   │ JSON API    │◄────────┤  (1 client, change-diff)  │    │
  │   │ :8765       │ loopback│            │              │    │
  │   └─────────────┘         │            ▼ SSE /events  │    │
  │                           └────────────┼──────────────┘    │
  │                                        │                   │
  └────────────────────────────────────────┼───────────────────┘
                                            │ one EventSource
                                            ▼
                                    ┌───────────────┐
                                    │  browsers     │  (many)
                                    └───────────────┘
```

Key properties:

- **One upstream client.** The poller is a singleton (`lib/stream/runtime.ts`).
  No matter how many browser tabs connect, the hub is polled at fixed intervals
  by a single process.
- **Change-diff.** The poller (`lib/stream/poller.ts`) only emits an event when
  a source's serialized response actually changes, and it tracks hub
  reachability as a separate `hub-status` (`up`/`down`) signal.
- **Per-panel fan-out.** The broadcaster (`lib/stream/broadcaster.ts`) keeps the
  last-known value for each event and replays it to any new client on connect,
  so a freshly opened tab paints immediately without waiting for the next poll.
- **Bounded client count.** The broadcaster caps concurrent SSE clients
  (default 50). `/events` returns `503 hub at capacity` when full.
- **Validated reads.** Every hub response is fetched with a timeout and parsed
  with a zod schema (`lib/hub/client.ts`, `lib/hub/schemas.ts`).

### Polled sources

The poller reads these hub endpoints at fixed intervals (`lib/stream/sources.ts`):

| Event          | Hub endpoint                  | Interval |
| -------------- | ----------------------------- | -------- |
| `fleet-status` | `/api/fleet-status`           | 5s       |
| `ingest-rate`  | `/api/ingest-rate`            | 5s       |
| `spark`        | `/api/spark?hours=2`          | 15s      |
| `nodes-detail` | `/api/nodes-detail?hours=24`  | 15s      |
| `heatmap-loss` | `/api/heatmap?metric=loss`    | 30s      |
| `heatmap-rtt`  | `/api/heatmap?metric=rtt`     | 30s      |
| `heatmap-bw`   | `/api/heatmap?metric=bw`      | 30s      |

The SSE stream also sends periodic heartbeat comments and a `hub-status` event
whenever the hub transitions between reachable and unreachable.

## Requirements

- **Node.js 20+** recommended (Next.js 15 requires at least Node 18.18).
- **pnpm**
- A running **smokemon hub** reachable at `SMOKEMON_HUB_API` (default
  `http://127.0.0.1:8765`). Running the dashboard on the hub box and talking to
  the hub over loopback is the intended deployment.

## Setup and run

Install dependencies:

```bash
pnpm install
```

Development (hot reload):

```bash
pnpm dev
```

Production:

```bash
pnpm build
pnpm start
```

The dashboard listens on port **3000** by default. To change it, set `PORT`:

```bash
PORT=4000 pnpm start
```

### Scripts

| Script           | Command                          | Purpose                              |
| ---------------- | -------------------------------- | ------------------------------------ |
| `pnpm dev`       | `next dev`                       | Development server                   |
| `pnpm build`     | `next build`                     | Production build                     |
| `pnpm start`     | `next start`                     | Serve the production build           |
| `pnpm lint`      | `eslint`                         | Lint                                 |
| `pnpm typecheck` | `tsc --noEmit`                   | Type check                           |
| `pnpm test`      | `vitest run --passWithNoTests`   | Unit/component tests                 |
| `pnpm test:watch`| `vitest`                         | Tests in watch mode                  |
| `pnpm e2e`       | `playwright test`                | End-to-end tests (see Testing)       |

## Configuration

Configuration is via environment variables. See [`.env.example`](.env.example).

| Variable          | Default                  | Description                                            |
| ----------------- | ------------------------ | ------------------------------------------------------ |
| `SMOKEMON_HUB_API`| `http://127.0.0.1:8765`  | Base URL of the hub's read-only JSON API.              |
| `PORT`            | `3000`                   | Port the Next.js server listens on (standard Next env).|

The SSE client cap is currently a **hardcoded default of 50** in
`lib/stream/broadcaster.ts` and is not read from the environment. It is
injectable for tests but uses the default in production.

## What the dashboard shows

A single **Fleet overview** page with two view modes, toggled in the header:

- **Ops** — KPI cards, ingest-rate chart, loss/RTT/bandwidth heatmap, and the
  per-node table.
- **Network** — a fleet topology view (hub at the center, every node placed
  around it; glyph size encodes RTT, color encodes state).

Panels:

- **KPI row** — current per-state node counts (healthy / warn / down / stale)
  with each state's share of the fleet. No fabricated trend lines: the hub
  exposes only current counts, so the cards show exactly what is measured.
- **Ingest rate** — wire throughput over time as an area chart, plus rows/s and
  total bytes, with an explicit "Idle" state when no bytes are flowing.
- **Heatmap** — per-node values by hour over the last 24h, switchable between
  loss, RTT, and bandwidth.
- **Node table** — per-node RTT, loss, CPU, memory, temperature, uptime, and
  age, sorted worst-first, with a real sparkline trend per node (an explicit
  dash when there isn't enough series data).
- **Hub banner** — a live connectivity indicator (connected / unreachable /
  connecting). State is never conveyed by color alone.

Everything updates live over the single SSE connection. When the hub is
unreachable, panels show honest stale/empty states rather than guessing or
showing fabricated data.

## Testing

```bash
pnpm test       # Vitest unit/component tests
pnpm typecheck  # tsc --noEmit
pnpm lint       # eslint
pnpm e2e        # Playwright end-to-end tests
```

Test fixtures (`lib/hub/__fixtures__/`) are **real captured hub responses**, not
synthetic data, so components and parsing are exercised against the shapes the
hub actually emits.

> Note: the Playwright end-to-end suite (`pnpm e2e`) is wired up via the `e2e`
> script and `@playwright/test`; the e2e tests themselves are added in a later
> task.

## Relationship to the hub repo

This is a separate repository. The Python smokemon hub is unchanged — this
dashboard only consumes the hub's existing read-only JSON API. Do not add any
node-side behavior here; this project lives entirely on the hub box.

## Troubleshooting

- **`Next.js inferred your workspace root` / multiple lockfiles warning.** If a
  lockfile exists in a parent directory, Next may infer the wrong workspace root
  for output file tracing. This repo sets `outputFileTracingRoot` to the
  dashboard directory in [`next.config.ts`](next.config.ts) to silence it; the
  warning is harmless either way.
- **`503 hub at capacity` on `/events`.** The SSE client cap (50) is reached.
  Close unused tabs or raise the cap in `lib/stream/broadcaster.ts`.
- **Panels stuck on skeletons / "Hub unreachable" banner.** The hub at
  `SMOKEMON_HUB_API` is not reachable. Verify the hub is running and the URL/port
  are correct (default `http://127.0.0.1:8765`).
