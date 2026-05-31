// Real captured hub payloads, parsed through the same Zod schemas the wire
// uses. Parsing here doubles as a guard that the fixtures stay schema-valid and
// gives the component tests fully-typed data (no `any`, no hand-written mocks).
import fleetStatus from "@/lib/hub/__fixtures__/fleet-status.json";
import nodesDetail from "@/lib/hub/__fixtures__/nodes-detail.json";
import heatmap from "@/lib/hub/__fixtures__/heatmap.json";
import ingestRate from "@/lib/hub/__fixtures__/ingest-rate.json";
import spark from "@/lib/hub/__fixtures__/spark.json";
import { FleetStatus, NodesDetail, Heatmap, IngestRate, Spark } from "@/lib/hub/schemas";

export const fleetStatusFixture = FleetStatus.parse(fleetStatus);
export const nodesDetailFixture = NodesDetail.parse(nodesDetail);
export const heatmapFixture = Heatmap.parse(heatmap);
export const ingestRateFixture = IngestRate.parse(ingestRate);
export const sparkFixture = Spark.parse(spark);
