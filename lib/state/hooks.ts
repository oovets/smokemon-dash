"use client";

import { useQuery, skipToken, type UseQueryResult } from "@tanstack/react-query";
import type {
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
} from "@/lib/hub/types";
import { Ports as PortsSchema } from "@/lib/hub/schemas";
import type { HubStatusValue } from "./events";
import type { HeatmapMetric } from "./ui";

// Read-only view into a cache key written by the SSE bridge (useHubStream).
// `queryFn: skipToken` tells React Query this query has no fetcher: it never
// fetches (so no "missing queryFn" warning) while setQueryData still populates
// the cache regardless. Returns undefined until the first event.
function useStream<T>(key: string): T | undefined {
  const { data } = useQuery<T>({ queryKey: [key], queryFn: skipToken });
  return data;
}

export const useFleetStatus = (): FleetStatus | undefined => useStream<FleetStatus>("fleet-status");
export const useIngestRate = (): IngestRate | undefined => useStream<IngestRate>("ingest-rate");
export const useNodesDetail = (): NodesDetail | undefined => useStream<NodesDetail>("nodes-detail");
export const useHeatmap = (metric: HeatmapMetric): Heatmap | undefined =>
  useStream<Heatmap>(`heatmap-${metric}`);
export const useRisks = (): Risks | undefined => useStream<Risks>("risks");
export const useCost = (): Cost | undefined => useStream<Cost>("cost");
export const useInventory = (): Inventory | undefined => useStream<Inventory>("inventory");
export const useServices = (): Services | undefined => useStream<Services>("services");
export const useNetwork = (): Network | undefined => useStream<Network>("network");
export const useLogs = (): Logs | undefined => useStream<Logs>("logs");
export const useHubStatus = (): HubStatusValue | undefined => useStream<HubStatusValue>("hub-status");

// Spark arrives wrapped as { spark: { node: [...] } }. Unwrap it so components
// consume a plain node -> series map.
export function useSpark(): Record<string, (number | null)[]> | undefined {
  return useStream<Spark>("spark")?.spark;
}

// Per-node listening/outbound ports, fetched ON-DEMAND (never streamed: the hub's /api/ports
// requires a node param, and streaming every node would grow the edge footprint). Hits the
// dashboard's own BFF route, which proxies a single node through the validating hub client; we
// re-parse with the Ports schema here too because the BFF response is still a trust boundary.
// Keyed under a distinct ["node-ports", node] namespace so it can never collide with the
// SSE-written stream caches, and enabled only while a node is selected (the drawer is open).
export function useNodePorts(node: string | null): UseQueryResult<Ports> {
  return useQuery<Ports>({
    queryKey: ["node-ports", node],
    enabled: !!node,
    queryFn: async ({ signal }) => {
      const res = await fetch(`/api/ports?node=${encodeURIComponent(node!)}`, {
        cache: "no-store",
        signal,
      });
      if (!res.ok) throw new Error(`ports request failed: HTTP ${res.status}`);
      return PortsSchema.parse(await res.json());
    },
  });
}
