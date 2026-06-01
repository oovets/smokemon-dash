import type { ZodType } from "zod";
import {
  FleetStatus,
  Heatmap,
  IngestRate,
  NodesDetail,
  Spark,
  Risks,
  Cost,
  Inventory,
  Services,
  Network,
  Logs,
} from "@/lib/hub/schemas";

export type SourceName =
  | "fleet-status" | "ingest-rate" | "spark" | "nodes-detail"
  | "heatmap-loss" | "heatmap-rtt" | "heatmap-bw" | "risks" | "cost"
  | "inventory" | "services" | "network" | "logs";

export interface Source {
  event: SourceName;
  path: string;
  intervalMs: number;
  schema: ZodType<unknown>;
}

export const SOURCES: Source[] = [
  { event: "fleet-status", path: "/api/fleet-status", intervalMs: 5_000, schema: FleetStatus },
  { event: "ingest-rate", path: "/api/ingest-rate", intervalMs: 5_000, schema: IngestRate },
  { event: "spark", path: "/api/spark?hours=2", intervalMs: 15_000, schema: Spark },
  { event: "nodes-detail", path: "/api/nodes-detail?hours=24", intervalMs: 15_000, schema: NodesDetail },
  { event: "heatmap-loss", path: "/api/heatmap?metric=loss", intervalMs: 30_000, schema: Heatmap },
  { event: "heatmap-rtt", path: "/api/heatmap?metric=rtt", intervalMs: 30_000, schema: Heatmap },
  { event: "heatmap-bw", path: "/api/heatmap?metric=bw", intervalMs: 30_000, schema: Heatmap },
  // risks is the heaviest endpoint (per-node detect_incidents + anomaly frame), which the
  // hub's own UI only loads on demand. Poll it on the slowest cadence so the BFF never turns
  // it into a hot path against the hub.
  { event: "risks", path: "/api/risks?hours=24", intervalMs: 30_000, schema: Risks },
  // cost accrues slowly (measured ship volume since hub start), so the slowest cadence
  // is plenty fresh and keeps the BFF's footprint on the hub minimal.
  { event: "cost", path: "/api/cost?hours=24", intervalMs: 60_000, schema: Cost },
  // inventory is delta-coded device facts that change rarely (hardware/os/runtime), so the
  // slowest cadence is plenty fresh.
  { event: "inventory", path: "/api/inventory", intervalMs: 60_000, schema: Inventory },
  // services is the latest-row-per-entity service rollup; it changes on the probe cadence,
  // so a moderate interval keeps the table current without hammering the hub.
  { event: "services", path: "/api/services", intervalMs: 30_000, schema: Services },
  // network is per-app throughput over a 6h window with the per-node breakdown the hub UI
  // uses; the window moves slowly, so 30s is ample.
  { event: "network", path: "/api/network?hours=6&by_node=1", intervalMs: 30_000, schema: Network },
  // logs is a bounded newest-first event feed (elevated severity, capped server-side); poll
  // faster than the rest so new incidents surface promptly while staying read-only.
  { event: "logs", path: "/api/logs?hours=24&severity=elevated", intervalMs: 15_000, schema: Logs },
];
