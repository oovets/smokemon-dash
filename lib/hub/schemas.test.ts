import { describe, it, expect } from "vitest";
import fleetStatusFixture from "./__fixtures__/fleet-status.json";
import heatmapFixture from "./__fixtures__/heatmap.json";
import ingestRateFixture from "./__fixtures__/ingest-rate.json";
import nodesDetailFixture from "./__fixtures__/nodes-detail.json";
import sparkFixture from "./__fixtures__/spark.json";
import risksFixture from "./__fixtures__/risks.json";
import costFixture from "./__fixtures__/cost.json";
import inventoryFixture from "./__fixtures__/inventory.json";
import servicesFixture from "./__fixtures__/services.json";
import networkFixture from "./__fixtures__/network.json";
import logsFixture from "./__fixtures__/logs.json";
import portsFixture from "./__fixtures__/ports.json";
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
  Ports,
} from "./schemas";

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
  it("parses a real risks response (incidents + anomalies present)", () => {
    const parsed = Risks.parse(risksFixture);
    expect(parsed.incidents.length).toBeGreaterThan(0);
    expect(parsed.anomalies.length).toBeGreaterThan(0);
    // anomaly signals stay typed as [name, z-score] tuples, not loose arrays.
    const firstAnomaly = parsed.anomalies[0];
    expect(firstAnomaly?.signals[0]).toHaveLength(2);
  });
  it("rejects a risks payload whose incident is missing severity", () => {
    const bad = {
      ...risksFixture,
      incidents: [{ node: "x", klass: "loss", start: 1 }],
    };
    expect(() => Risks.parse(bad)).toThrow();
  });
  it("parses a real cost response with nullable projections + top tables", () => {
    const parsed = Cost.parse(costFixture);
    expect(parsed.nodes.length).toBeGreaterThan(0);
    const first = parsed.nodes[0];
    expect(typeof first?.wire_bytes).toBe("number");
    expect(Array.isArray(first?.top)).toBe(true);
  });
  it("rejects a cost payload whose node wire_bytes is a string", () => {
    const bad = {
      ...costFixture,
      nodes: [{ ...costFixture.nodes[0], wire_bytes: "123" }],
    };
    expect(() => Cost.parse(bad)).toThrow();
  });
  it("parses a real inventory response with per-node {value, kind} facts", () => {
    const parsed = Inventory.parse(inventoryFixture);
    expect(parsed.nodes.length).toBeGreaterThan(0);
    const first = parsed.nodes[0];
    expect(first?.facts.arch?.kind).toBe("runtime");
    expect(typeof first?.facts.arch?.value).toBe("string");
  });
  it("rejects an inventory fact missing its kind", () => {
    const bad = {
      ...inventoryFixture,
      nodes: [{ node: "x", facts: { arch: { value: "arm64" } }, updated_s: 1 }],
    };
    expect(() => Inventory.parse(bad)).toThrow();
  });
  it("parses a real services response (empty probe lists on this host)", () => {
    const parsed = Services.parse(servicesFixture);
    expect(Array.isArray(parsed.docker)).toBe(true);
    expect(Array.isArray(parsed.redis)).toBe(true);
    expect(Array.isArray(parsed.procs)).toBe(true);
    expect(Array.isArray(parsed.streams)).toBe(true);
  });
  it("rejects a services payload whose docker list is not an array", () => {
    const bad = { ...servicesFixture, docker: {} };
    expect(() => Services.parse(bad)).toThrow();
  });
  it("parses a real network response (apps empty on this host)", () => {
    const parsed = Network.parse(networkFixture);
    expect(parsed.by_node).toBeDefined();
    expect(Array.isArray(parsed.apps)).toBe(true);
  });
  it("rejects a network app missing its throughput series", () => {
    const bad = {
      ...networkFixture,
      apps: [{ port: 443, app: "https", total: 1 }],
    };
    expect(() => Network.parse(bad)).toThrow();
  });
  it("parses a real logs response with discriminated event rows", () => {
    const parsed = Logs.parse(logsFixture);
    expect(parsed.rows.length).toBeGreaterThan(0);
    const first = parsed.rows[0];
    expect(first?.kind).toBe("event");
    expect(typeof first?.sev).toBe("number");
  });
  it("rejects a logs row with an unknown kind", () => {
    const bad = {
      ...logsFixture,
      rows: [{ ...logsFixture.rows[0], kind: "mystery" }],
    };
    expect(() => Logs.parse(bad)).toThrow();
  });
  it("parses a real ports response (null ts + empty lists on this host)", () => {
    const parsed = Ports.parse(portsFixture);
    expect(parsed.node).toBe("mac-local");
    // The ports probe is not deployed on this host, so ts is null and both
    // sides are genuinely empty - the real empty state, never fabricated rows.
    expect(parsed.ts).toBeNull();
    expect(Array.isArray(parsed.listen)).toBe(true);
    expect(Array.isArray(parsed.out)).toBe(true);
    expect(parsed.listen).toHaveLength(0);
    expect(parsed.out).toHaveLength(0);
  });
  it("rejects a ports row whose port is a string", () => {
    const bad = {
      ...portsFixture,
      listen: [{ proto: "tcp", port: "443", conns: 1, peers: 1, bytes_sent: 0, bytes_recv: 0 }],
    };
    expect(() => Ports.parse(bad)).toThrow();
  });
});
