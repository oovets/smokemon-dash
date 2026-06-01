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

// GET /api/risks (hubapi.risks): the fleet-wide "what's failing / about to fail" feed.
// severity is the hub's 1..3 scale (1 watch, 2 warn, 3 critical). The shapes below mirror
// hubapi.risks exactly; fields the detectors omit on some entries are kept optional so the
// schema validates the real captured payload without widening the known fields to unknown.

// A recent network/HTTP incident (detect_incidents + _http_error_incidents).
export const RiskIncident = z.object({
  node: z.string(),
  klass: z.string(),
  severity: z.number(),
  start: z.number(),
  scope: z.string().optional(),
  detail: z.string().optional(),
  end: z.number().optional(),
  duration_s: z.number().optional(),
});

// A predictive death-clock ETA (disk-full / sd-wear / thermal). eta_s is null for
// the throttle clock, which has no projection.
export const RiskClock = z.object({
  node: z.string(),
  kind: z.string(),
  eta_s: z.number().nullable(),
  severity: z.number(),
  detail: z.string(),
});

// A multivariate anomaly: joint co-deviation across host/network signals. signals is a
// list of [name, z-score] pairs the detector flagged.
export const RiskAnomaly = z.object({
  node: z.string(),
  ts: z.number(),
  score: z.number(),
  severity: z.number(),
  signals: z.array(z.tuple([z.string(), z.number()])),
  detail: z.string(),
});

// A current service/host degradation, annotated with paging/delivery state. Service
// alerts carry per-entity extras whose shape varies by source (docker/redis/proc/stream),
// so unknown keys pass through rather than being stripped or rejected.
export const RiskAlert = z
  .object({
    node: z.string(),
    kind: z.string(),
    severity: z.number(),
    detail: z.string(),
    label: z.string().optional(),
    summary: z.string().optional(),
    muted: z.boolean().optional(),
    notified: z.boolean().optional(),
    since_s: z.number().nullable().optional(),
  })
  .passthrough();

// A per-node correlated incident group (storm dedup); members ride along so the panel
// can expand them.
export const RiskIncidentGroup = z.object({
  node: z.string(),
  severity: z.number(),
  klass: z.string(),
  count: z.number(),
  detail: z.string(),
  members: z.array(RiskIncident),
});

export const Risks = z.object({
  now: z.number(),
  hours: z.number(),
  clocks: z.array(RiskClock),
  alerts: z.array(RiskAlert),
  incidents: z.array(RiskIncident),
  incident_groups: z.array(RiskIncidentGroup),
  anomalies: z.array(RiskAnomaly),
});

// GET /api/cost (hubapi.ship_volume): measured per-node ship cost - the ACTUAL compressed
// bytes each node pushed (summed from ingest_log), not a from-DB estimate. *_per_day fields
// are null until a node has enough observed span to project; smoke_* exist only for nodes
// that report smokemon's own cpu/rss. Mirrors ship_volume exactly.
export const CostTopTable = z.object({ t: z.string(), n: z.number() });

export const CostNode = z.object({
  node: z.string(),
  wire_bytes: z.number(),
  raw_bytes: z.number(),
  rows: z.number(),
  posts: z.number(),
  observed_s: z.number(),
  wire_bytes_per_day: z.number().nullable(),
  rows_per_day: z.number().nullable(),
  cost_window: z.number(),
  cost_per_day: z.number().nullable(),
  ratio: z.number().nullable(),
  top: z.array(CostTopTable),
  smoke_cpu_pct: z.number().optional(),
  smoke_rss_mb: z.number().optional(),
});

export const Cost = z.object({
  now: z.number(),
  hours: z.number(),
  nodes: z.array(CostNode),
  gb_rate: z.number(),
  cost_per_day_total: z.number(),
  cost_window_total: z.number(),
});

// GET /api/inventory (hubapi.inventory): per-node device/environment facts from the
// delta-coded device_facts table. Each fact is {value, kind} where kind groups facts for
// rendering (hw / os / net / runtime); value is the raw TEXT column and may be null.
// updated_s is "seconds since this node's most recent fact change" (null if never seen).
export const InventoryFact = z.object({
  value: z.string().nullable(),
  kind: z.string(),
});

export const InventoryNode = z.object({
  node: z.string(),
  facts: z.record(z.string(), InventoryFact),
  updated_s: z.number().nullable(),
});

export const Inventory = z.object({
  now: z.number(),
  nodes: z.array(InventoryNode),
});

// GET /api/services (hubapi.services): fleet-wide latest service telemetry. Each list is the
// most-recent row per (node, entity); lists are empty when a probe is unused fleet-wide (the
// genuine current state on a single-node hub). Numeric gauges are nullable; integer flags
// (running/oom_killed/connected/ok) ride the wire as 0/1 ints or booleans, so they stay
// tolerant. Shapes mirror the services() builder exactly.
const IntBool = z.union([z.number(), z.boolean()]).nullable();

export const ServiceDocker = z.object({
  node: z.string(),
  name: z.string(),
  image: z.string().nullable(),
  state: z.string().nullable(),
  running: IntBool,
  health: z.string().nullable(),
  exit_code: z.number().nullable(),
  restart_count: z.number().nullable(),
  oom_killed: IntBool,
  cpu_pct: z.number().nullable(),
  mem_mb: z.number().nullable(),
  pids: z.number().nullable(),
  age_s: z.number().nullable(),
  bad: z.boolean(),
});

export const ServiceRedisStream = z.object({
  stream: z.string(),
  xlen: z.number().nullable(),
  pending: z.number().nullable(),
});

export const ServiceRedis = z.object({
  node: z.string(),
  instance: z.string(),
  connected: IntBool,
  used_memory_mb: z.number().nullable(),
  connected_clients: z.number().nullable(),
  blocked_clients: z.number().nullable(),
  ops_per_sec: z.number().nullable(),
  evicted_keys: z.number().nullable(),
  rejected_connections: z.number().nullable(),
  age_s: z.number().nullable(),
  streams: z.array(ServiceRedisStream),
});

export const ServiceProc = z.object({
  node: z.string(),
  label: z.string(),
  count: z.number().nullable(),
  cpu_pct: z.number().nullable(),
  rss_mb: z.number().nullable(),
  uptime_s: z.number().nullable(),
  restarts: z.number().nullable(),
  age_s: z.number().nullable(),
});

export const ServiceStream = z.object({
  node: z.string(),
  url: z.string(),
  ok: IntBool,
  latency_ms: z.number().nullable(),
  status: z.string().nullable(),
  age_s: z.number().nullable(),
});

export const Services = z.object({
  now: z.number(),
  docker: z.array(ServiceDocker),
  docker_down: z.array(z.string()),
  redis: z.array(ServiceRedis),
  procs: z.array(ServiceProc),
  streams: z.array(ServiceStream),
});

// GET /api/network (hubapi.network): per-application throughput (bytes/s) over the window,
// busiest-first. `apps` is empty when no port_samples exist in the window (the genuine state
// on this host). With by_node, each app also carries a per-node breakdown (busiest-first,
// remainder folded into a synthetic "+N more" entry). Series are bytes/s per bucket.
export const NetworkAppNode = z.object({
  node: z.string(),
  series: z.array(z.number()),
  total: z.number(),
});

export const NetworkApp = z.object({
  port: z.number(),
  app: z.string(),
  series: z.array(z.number()),
  total: z.number(),
  nodes: z.array(NetworkAppNode).optional(),
});

export const Network = z.object({
  now: z.number(),
  hours: z.number(),
  node: z.string(),
  buckets: z.number(),
  since: z.number(),
  width: z.number(),
  by_node: z.boolean(),
  apps: z.array(NetworkApp),
});

// GET /api/logs (hubapi.events_log): merged newest-first stream of ext_events + log_excerpts.
// Two row kinds share a common head: "event" rows are probe/http events; "log" rows are
// incident log tails carrying extra capture metadata (bytes/dropped/truncated). sev is the
// hub's 1..3 rank. node may be null for fleet-level events.
export const LogEventRow = z.object({
  kind: z.literal("event"),
  ts: z.number(),
  node: z.string().nullable(),
  source: z.string(),
  severity: z.string(),
  label: z.string(),
  detail: z.string(),
  sev: z.number(),
});

export const LogTailRow = z.object({
  kind: z.literal("log"),
  ts: z.number(),
  node: z.string().nullable(),
  source: z.string(),
  severity: z.string(),
  label: z.string(),
  detail: z.string(),
  sev: z.number(),
  bytes: z.number().nullable(),
  dropped: z.number().nullable(),
  truncated: z.boolean(),
});

export const LogRow = z.discriminatedUnion("kind", [LogEventRow, LogTailRow]);

export const Logs = z.object({
  now: z.number(),
  hours: z.number(),
  node: z.string(),
  severity: z.string(),
  rows: z.array(LogRow),
});

// GET /api/ports?node=<node> (hubapi.ports): the latest per-port connection snapshot for ONE
// node, split into inbound listening services (`listen`) and outbound remote-service ports
// (`out`), each busiest-first. `conns`/`peers` are coalesced to 0 by the builder; `bytes_sent`/
// `bytes_recv` ride the wire raw and may be null. `ts` is null (and both lists empty) when the
// node has no port_samples (ports probe not deployed / no data yet) - the genuine empty state.
// Unlike every other source this REQUIRES a node param, so it is fetched on-demand (drawer open)
// rather than streamed: streaming ports for every node would grow the footprint. Mirrors the
// ports() builder exactly.
export const PortRow = z.object({
  proto: z.string(),
  port: z.number(),
  conns: z.number(),
  peers: z.number(),
  bytes_sent: z.number().nullable(),
  bytes_recv: z.number().nullable(),
});

export const Ports = z.object({
  now: z.number(),
  node: z.string(),
  ts: z.number().nullable(),
  listen: z.array(PortRow),
  out: z.array(PortRow),
});
