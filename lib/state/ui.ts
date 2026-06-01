import { create } from "zustand";

export type ViewMode = "ops" | "network";
export type HeatmapMetric = "loss" | "rtt" | "bw";

interface UiState {
  viewMode: ViewMode;
  heatmapMetric: HeatmapMetric;
  // The node whose detail drawer is open, or null when the drawer is closed. Held in shared
  // UI state so any view (Nodes table row, Network glyph) can open it and a single drawer
  // instance reacts.
  selectedNode: string | null;
  setViewMode: (m: ViewMode) => void;
  setHeatmapMetric: (m: HeatmapMetric) => void;
  openNodeDetail: (node: string) => void;
  closeNodeDetail: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  viewMode: "ops",
  heatmapMetric: "loss",
  selectedNode: null,
  setViewMode: (viewMode) => set({ viewMode }),
  setHeatmapMetric: (heatmapMetric) => set({ heatmapMetric }),
  openNodeDetail: (selectedNode) => set({ selectedNode }),
  closeNodeDetail: () => set({ selectedNode: null }),
}));
