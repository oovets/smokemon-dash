import type {
  FleetStatus,
  FleetNode,
  NodesDetail,
  Cost,
  CostNode,
  Risks,
  Inventory,
  InventoryNode,
} from "@/lib/hub/types";

export type NodesDetailNode = NodesDetail["nodes"][number];

export interface NodeDetailSources {
  fleet?: FleetStatus;
  detail?: NodesDetail;
  cost?: Cost;
  risks?: Risks;
  inventory?: Inventory;
  spark?: Record<string, (number | null)[]>;
}

export interface ComposedNodeDetail {
  node: string;
  // Live 5s row and the 24h/cost-enriched row; either may be missing if its source has not
  // streamed yet. The header prefers whichever carries a state.
  live?: FleetNode;
  detail?: NodesDetailNode;
  cost?: CostNode;
  // The fleet-wide risks object filtered to just this node, so the existing RisksPanelView
  // (and its severity counting) can be reused verbatim. Always present when risks streamed.
  risks?: Risks;
  riskCount: number;
  facts?: InventoryNode;
  spark?: (number | null)[];
}

// Compose everything known about one node from the already-streamed caches. Pure: no hooks,
// no fetching. The drawer reuses this so its content is unit-tested directly against the real
// fixtures, and so it adds ZERO new hub endpoints (lighter footprint).
export function composeNodeDetail(node: string, sources: NodeDetailSources): ComposedNodeDetail {
  const { fleet, detail, cost, risks, inventory, spark } = sources;

  const live = fleet?.nodes.find((n) => n.node === node);
  const detailNode = detail?.nodes.find((n) => n.node === node);
  const costNode = cost?.nodes.find((n) => n.node === node);
  const facts = inventory?.nodes.find((n) => n.node === node);

  let nodeRisks: Risks | undefined;
  let riskCount = 0;
  if (risks) {
    const clocks = risks.clocks.filter((c) => c.node === node);
    const alerts = risks.alerts.filter((a) => a.node === node);
    const incidents = risks.incidents.filter((i) => i.node === node);
    const incident_groups = risks.incident_groups.filter((g) => g.node === node);
    const anomalies = risks.anomalies.filter((a) => a.node === node);
    riskCount = clocks.length + alerts.length + incidents.length + anomalies.length;
    nodeRisks = { ...risks, clocks, alerts, incidents, incident_groups, anomalies };
  }

  return {
    node,
    live,
    detail: detailNode,
    cost: costNode,
    risks: nodeRisks,
    riskCount,
    facts,
    spark: spark?.[node],
  };
}
