import { z, type ZodType } from "zod";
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

// The poller-driven data events. Each inbound SSE frame is validated with
// the same Zod schema the server uses, so the wire stays a trust boundary on
// the client side too.
export const EVENT_SCHEMAS = {
  "fleet-status": FleetStatus,
  "ingest-rate": IngestRate,
  spark: Spark,
  "nodes-detail": NodesDetail,
  "heatmap-loss": Heatmap,
  "heatmap-rtt": Heatmap,
  "heatmap-bw": Heatmap,
  risks: Risks,
  cost: Cost,
  inventory: Inventory,
  services: Services,
  network: Network,
  logs: Logs,
} satisfies Record<string, ZodType<unknown>>;

export type StreamEvent = keyof typeof EVENT_SCHEMAS;
export const STREAM_EVENTS = Object.keys(EVENT_SCHEMAS) as StreamEvent[];

// hub-status is emitted by the poller (not a polled source) as a connectivity
// signal. Validated like the rest rather than trusted blindly.
export const HubStatus = z.object({
  status: z.enum(["up", "down"]),
  ts: z.number(),
});
export type HubStatusValue = z.infer<typeof HubStatus>;
