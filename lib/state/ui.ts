import { create } from "zustand";

export type ViewMode = "ops" | "network";
export type HeatmapMetric = "loss" | "rtt" | "bw";

interface UiState {
  viewMode: ViewMode;
  heatmapMetric: HeatmapMetric;
  setViewMode: (m: ViewMode) => void;
  setHeatmapMetric: (m: HeatmapMetric) => void;
}

export const useUiStore = create<UiState>((set) => ({
  viewMode: "ops",
  heatmapMetric: "loss",
  setViewMode: (viewMode) => set({ viewMode }),
  setHeatmapMetric: (heatmapMetric) => set({ heatmapMetric }),
}));
