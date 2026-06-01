// Real captured hub payloads, parsed through the same Zod schemas the wire
// uses. Parsing here doubles as a guard that the fixtures stay schema-valid and
// gives the component tests fully-typed data (no `any`, no hand-written mocks).
import fleetStatus from "@/lib/hub/__fixtures__/fleet-status.json";
import nodesDetail from "@/lib/hub/__fixtures__/nodes-detail.json";
import heatmap from "@/lib/hub/__fixtures__/heatmap.json";
import ingestRate from "@/lib/hub/__fixtures__/ingest-rate.json";
import spark from "@/lib/hub/__fixtures__/spark.json";
import risks from "@/lib/hub/__fixtures__/risks.json";
import cost from "@/lib/hub/__fixtures__/cost.json";
import inventory from "@/lib/hub/__fixtures__/inventory.json";
import services from "@/lib/hub/__fixtures__/services.json";
import network from "@/lib/hub/__fixtures__/network.json";
import logs from "@/lib/hub/__fixtures__/logs.json";
import ports from "@/lib/hub/__fixtures__/ports.json";
import {
  FleetStatus,
  NodesDetail,
  Heatmap,
  IngestRate,
  Spark,
  Risks,
  Cost,
  Inventory,
  Services,
  Network,
  Logs,
  Ports,
} from "@/lib/hub/schemas";

export const fleetStatusFixture = FleetStatus.parse(fleetStatus);
export const nodesDetailFixture = NodesDetail.parse(nodesDetail);
export const heatmapFixture = Heatmap.parse(heatmap);
export const ingestRateFixture = IngestRate.parse(ingestRate);
export const sparkFixture = Spark.parse(spark);
export const risksFixture = Risks.parse(risks);
export const costFixture = Cost.parse(cost);
export const inventoryFixture = Inventory.parse(inventory);
export const servicesFixture = Services.parse(services);
export const networkFixture = Network.parse(network);
export const logsFixture = Logs.parse(logs);
export const portsFixture = Ports.parse(ports);
