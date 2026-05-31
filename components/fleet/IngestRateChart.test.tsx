import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { IngestRateChartView } from "./IngestRateChart";
import { ingestRateFixture } from "./test-fixtures";

describe("IngestRateChartView", () => {
  it("renders the idle all-zero series as a dashed baseline, not a crash", () => {
    // The captured ingest-rate fixture is fully idle (every bucket is 0).
    expect(ingestRateFixture.series_bytes.every((b) => b === 0)).toBe(true);
    const { container } = render(
      <IngestRateChartView data={ingestRateFixture} width={400} height={120} />,
    );
    expect(container.querySelector("svg")).toBeTruthy();
    expect(container.querySelector("line[stroke-dasharray]")).toBeTruthy();
  });

  it("draws an area path when the series has real throughput", () => {
    const active = { ...ingestRateFixture, bytes_per_s: 12, series_bytes: [0, 4, 9, 2, 7] };
    const { container } = render(
      <IngestRateChartView data={active} width={400} height={120} />,
    );
    expect(container.querySelector("path")).toBeTruthy();
    expect(container.querySelector("line[stroke-dasharray]")).toBeNull();
  });
});
