import { describe, it, expect, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { HeatmapView, HeatmapMetricSelector } from "./Heatmap";
import { heatmapFixture } from "./test-fixtures";
import { useUiStore } from "@/lib/state/ui";

describe("HeatmapView", () => {
  it("renders one labeled row per node in the real heatmap payload", () => {
    const { container } = render(<HeatmapView heatmap={heatmapFixture} width={900} />);
    const nodeCount = Object.keys(heatmapFixture.nodes).length;
    expect(container.querySelectorAll("[data-row]")).toHaveLength(nodeCount);
    expect(screen.getByText("world")).toBeInTheDocument();
  });

  it("draws cell rects for the grid", () => {
    const { container } = render(<HeatmapView heatmap={heatmapFixture} width={900} />);
    expect(container.querySelectorAll("rect").length).toBeGreaterThan(0);
  });
});

describe("HeatmapMetricSelector", () => {
  afterEach(() => {
    useUiStore.setState({ heatmapMetric: "loss" });
  });

  it("drives the ui store metric on click", () => {
    render(<HeatmapMetricSelector />);
    fireEvent.click(screen.getByRole("radio", { name: "RTT" }));
    expect(useUiStore.getState().heatmapMetric).toBe("rtt");
  });
});
