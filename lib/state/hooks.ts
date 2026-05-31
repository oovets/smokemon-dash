"use client";

import { useQuery } from "@tanstack/react-query";
import type { FleetStatus, Heatmap, IngestRate, NodesDetail, Spark } from "@/lib/hub/types";
import type { HubStatusValue } from "./events";
import type { HeatmapMetric } from "./ui";

// Read-only view into a cache key written by the SSE bridge (useHubStream).
// `enabled: false` + no queryFn means React Query never fetches; setQueryData
// still populates the cache regardless. Returns undefined until the first event.
function useStream<T>(key: string): T | undefined {
  const { data } = useQuery<T>({ queryKey: [key], enabled: false });
  return data;
}

export const useFleetStatus = (): FleetStatus | undefined => useStream<FleetStatus>("fleet-status");
export const useIngestRate = (): IngestRate | undefined => useStream<IngestRate>("ingest-rate");
export const useNodesDetail = (): NodesDetail | undefined => useStream<NodesDetail>("nodes-detail");
export const useHeatmap = (metric: HeatmapMetric): Heatmap | undefined =>
  useStream<Heatmap>(`heatmap-${metric}`);
export const useHubStatus = (): HubStatusValue | undefined => useStream<HubStatusValue>("hub-status");

// Spark arrives wrapped as { spark: { node: [...] } }. Unwrap it so components
// consume a plain node -> series map.
export function useSpark(): Record<string, (number | null)[]> | undefined {
  return useStream<Spark>("spark")?.spark;
}
