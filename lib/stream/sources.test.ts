import { describe, it, expect } from "vitest";
import { SOURCES } from "./sources";

describe("SOURCES", () => {
  it("declares the five v1 sources with positive intervals", () => {
    const names = SOURCES.map((s) => s.event).sort();
    expect(names).toEqual(["fleet-status", "heatmap", "ingest-rate", "nodes-detail", "spark"]);
    for (const s of SOURCES) {
      expect(s.intervalMs).toBeGreaterThan(0);
      expect(s.path.startsWith("/api/")).toBe(true);
    }
  });
});
