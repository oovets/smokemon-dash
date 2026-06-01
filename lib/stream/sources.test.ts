import { describe, it, expect } from "vitest";
import { SOURCES } from "./sources";

describe("SOURCES", () => {
  it("declares the thirteen sources with positive intervals", () => {
    const names = SOURCES.map((s) => s.event).sort();
    expect(names).toEqual([
      "cost",
      "fleet-status",
      "heatmap-bw",
      "heatmap-loss",
      "heatmap-rtt",
      "ingest-rate",
      "inventory",
      "logs",
      "network",
      "nodes-detail",
      "risks",
      "services",
      "spark",
    ]);
    for (const s of SOURCES) {
      expect(s.intervalMs).toBeGreaterThan(0);
      expect(s.path.startsWith("/api/")).toBe(true);
    }
  });
});
