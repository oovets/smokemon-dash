import { describe, it, expect, afterEach } from "vitest";
import { useUiStore } from "./ui";

const initial = { viewMode: "ops", heatmapMetric: "loss" } as const;

afterEach(() => {
  useUiStore.setState(initial);
});

describe("useUiStore", () => {
  it("starts in ops view with loss heatmap metric", () => {
    expect(useUiStore.getState().viewMode).toBe("ops");
    expect(useUiStore.getState().heatmapMetric).toBe("loss");
  });

  it("setViewMode switches between ops and network", () => {
    useUiStore.getState().setViewMode("network");
    expect(useUiStore.getState().viewMode).toBe("network");

    useUiStore.getState().setViewMode("ops");
    expect(useUiStore.getState().viewMode).toBe("ops");
  });

  it("setHeatmapMetric cycles through loss, rtt, bw", () => {
    useUiStore.getState().setHeatmapMetric("rtt");
    expect(useUiStore.getState().heatmapMetric).toBe("rtt");

    useUiStore.getState().setHeatmapMetric("bw");
    expect(useUiStore.getState().heatmapMetric).toBe("bw");
  });

  it("setters do not disturb the unrelated slice", () => {
    useUiStore.getState().setViewMode("network");
    expect(useUiStore.getState().heatmapMetric).toBe("loss");

    useUiStore.getState().setHeatmapMetric("rtt");
    expect(useUiStore.getState().viewMode).toBe("network");
  });
});
