import { z } from "zod";
import {
  FleetStatus,
  Heatmap,
  IngestRate,
  NodesDetail,
  Spark,
  FleetNode,
  NodeState,
  Risks,
  RiskIncident,
  RiskClock,
  RiskAnomaly,
  RiskAlert,
  RiskIncidentGroup,
  Cost,
  CostNode,
  Inventory,
  InventoryNode,
  InventoryFact,
  Services,
  ServiceDocker,
  ServiceRedis,
  ServiceProc,
  ServiceStream,
  Network,
  NetworkApp,
  Logs,
  LogRow,
  Ports,
  PortRow,
} from "./schemas";

export type NodeState = z.infer<typeof NodeState>;
export type FleetNode = z.infer<typeof FleetNode>;
export type FleetStatus = z.infer<typeof FleetStatus>;
export type NodesDetail = z.infer<typeof NodesDetail>;
export type Heatmap = z.infer<typeof Heatmap>;
export type IngestRate = z.infer<typeof IngestRate>;
export type Spark = z.infer<typeof Spark>;
export type Risks = z.infer<typeof Risks>;
export type RiskIncident = z.infer<typeof RiskIncident>;
export type RiskClock = z.infer<typeof RiskClock>;
export type RiskAnomaly = z.infer<typeof RiskAnomaly>;
export type RiskAlert = z.infer<typeof RiskAlert>;
export type RiskIncidentGroup = z.infer<typeof RiskIncidentGroup>;
export type Cost = z.infer<typeof Cost>;
export type CostNode = z.infer<typeof CostNode>;
export type Inventory = z.infer<typeof Inventory>;
export type InventoryNode = z.infer<typeof InventoryNode>;
export type InventoryFact = z.infer<typeof InventoryFact>;
export type Services = z.infer<typeof Services>;
export type ServiceDocker = z.infer<typeof ServiceDocker>;
export type ServiceRedis = z.infer<typeof ServiceRedis>;
export type ServiceProc = z.infer<typeof ServiceProc>;
export type ServiceStream = z.infer<typeof ServiceStream>;
export type Network = z.infer<typeof Network>;
export type NetworkApp = z.infer<typeof NetworkApp>;
export type Logs = z.infer<typeof Logs>;
export type LogRow = z.infer<typeof LogRow>;
export type Ports = z.infer<typeof Ports>;
export type PortRow = z.infer<typeof PortRow>;
