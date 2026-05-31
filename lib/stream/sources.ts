import type { ZodType } from "zod";
import { FleetStatus, Heatmap, IngestRate, NodesDetail, Spark } from "@/lib/hub/schemas";

export type SourceName =
  | "fleet-status" | "ingest-rate" | "spark" | "nodes-detail"
  | "heatmap-loss" | "heatmap-rtt" | "heatmap-bw";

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
];
