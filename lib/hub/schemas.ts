import { z } from "zod";

export const NodeState = z.enum(["healthy", "warn", "down", "stale"]);

export const FleetNode = z.object({
  node: z.string(),
  state: NodeState,
  rtt_ms: z.number().nullable(),
  loss_pct: z.number().nullable(),
  cpu: z.number().nullable(),
  mem: z.number().nullable(),
  temp: z.number().nullable(),
  age_s: z.number().nullable(),
});

export const FleetStatus = z.object({
  now: z.number(),
  stale_after_s: z.number(),
  counts: z.object({
    healthy: z.number(),
    warn: z.number(),
    down: z.number(),
    stale: z.number(),
  }),
  nodes: z.array(FleetNode),
});

export const NodesDetailNode = FleetNode.extend({
  uptime_pct: z.number().nullable(),
  rtt_ms_24h: z.number().nullable(),
  outage_pct: z.number().nullable(),
  rows_per_day: z.number().nullable(),
  wire_bytes_per_day: z.number().nullable(),
  smoke_cpu_pct: z.number().nullable(),
  smoke_rss_mb: z.number().nullable(),
  cost_per_day: z.number().nullable(),
  // svc is a phase-2 service rollup that v1 does not render; kept intentionally
  // tolerant (shape varies per node by docker/redis/pipeline presence).
  svc: z.record(z.string(), z.unknown()),
});

export const NodesDetail = z.object({
  now: z.number(),
  hours: z.number(),
  nodes: z.array(NodesDetailNode),
});

export const Heatmap = z.object({
  metric: z.enum(["loss", "rtt", "bw"]),
  hours: z.array(z.number()),
  nodes: z.record(z.string(), z.array(z.number().nullable())),
});

export const IngestRate = z.object({
  now: z.number(),
  window_s: z.number(),
  rate_window_s: z.number(),
  bucket_s: z.number(),
  buckets: z.number(),
  bytes_per_s: z.number(),
  rows_per_s: z.number(),
  series_bytes: z.array(z.number()),
  total_wire_bytes: z.number(),
  total_raw_bytes: z.number(),
  total_rows: z.number(),
  posts: z.number(),
  last_ts: z.number().nullable(),
});

// The hub's GET /api/spark wraps the per-node sparkline map (hubapi.sparklines) under a
// top-level "spark" key: {"spark": {node: [rtt|null per bucket]}}. The real captured
// fixture confirms this, so the schema validates the wrapper rather than a bare record.
export const Spark = z.object({
  spark: z.record(z.string(), z.array(z.number().nullable())),
});
