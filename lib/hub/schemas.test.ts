import { describe, it, expect } from "vitest";
import fleetStatusFixture from "./__fixtures__/fleet-status.json";
import heatmapFixture from "./__fixtures__/heatmap.json";
import ingestRateFixture from "./__fixtures__/ingest-rate.json";
import nodesDetailFixture from "./__fixtures__/nodes-detail.json";
import sparkFixture from "./__fixtures__/spark.json";
import { FleetStatus, Heatmap, IngestRate, NodesDetail, Spark } from "./schemas";

describe("hub schemas", () => {
  it("parses a real fleet-status response", () => {
    expect(() => FleetStatus.parse(fleetStatusFixture)).not.toThrow();
  });
  it("parses real heatmap/ingest-rate/nodes-detail/spark responses", () => {
    expect(() => Heatmap.parse(heatmapFixture)).not.toThrow();
    expect(() => IngestRate.parse(ingestRateFixture)).not.toThrow();
    expect(() => NodesDetail.parse(nodesDetailFixture)).not.toThrow();
    expect(() => Spark.parse(sparkFixture)).not.toThrow();
  });
  it("rejects a fleet-status missing only the nodes field", () => {
    expect(() => FleetStatus.parse({
      now: 1, stale_after_s: 300,
      counts: { healthy: 0, warn: 0, down: 0, stale: 0 },
    })).toThrow();
  });
  it("rejects wrong types (rtt_ms as string)", () => {
    const bad = { ...fleetStatusFixture, nodes: [{ node: "x", state: "healthy", rtt_ms: "12", loss_pct: 0, cpu: null, mem: null, temp: null, age_s: 1 }] };
    expect(() => FleetStatus.parse(bad)).toThrow();
  });
});
