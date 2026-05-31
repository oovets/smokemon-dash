import { z } from "zod";
import { FleetStatus, Heatmap, IngestRate, NodesDetail, Spark, FleetNode, NodeState } from "./schemas";

export type NodeState = z.infer<typeof NodeState>;
export type FleetNode = z.infer<typeof FleetNode>;
export type FleetStatus = z.infer<typeof FleetStatus>;
export type NodesDetail = z.infer<typeof NodesDetail>;
export type Heatmap = z.infer<typeof Heatmap>;
export type IngestRate = z.infer<typeof IngestRate>;
export type Spark = z.infer<typeof Spark>;
