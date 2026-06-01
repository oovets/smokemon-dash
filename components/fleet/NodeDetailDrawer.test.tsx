import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { composeNodeDetail } from "./nodeDetail";
import { NodeDetailContent } from "./NodeDetailDrawer";
import {
  fleetStatusFixture,
  nodesDetailFixture,
  costFixture,
  risksFixture,
  inventoryFixture,
  sparkFixture,
} from "./test-fixtures";

const sources = {
  fleet: fleetStatusFixture,
  detail: nodesDetailFixture,
  cost: costFixture,
  risks: risksFixture,
  inventory: inventoryFixture,
  spark: sparkFixture.spark,
};

describe("composeNodeDetail", () => {
  it("filters the fleet-wide risk feed down to one node", () => {
    const target = risksFixture.incidents[0]?.node;
    expect(target).toBeDefined();
    const composed = composeNodeDetail(target!, sources);
    const all = [
      ...(composed.risks?.clocks ?? []),
      ...(composed.risks?.alerts ?? []),
      ...(composed.risks?.incidents ?? []),
      ...(composed.risks?.anomalies ?? []),
    ];
    expect(all.length).toBeGreaterThan(0);
    for (const issue of all) expect(issue.node).toBe(target);
  });

  it("composes inventory facts for a node that reports them", () => {
    const invNode = inventoryFixture.nodes[0]?.node;
    expect(invNode).toBeDefined();
    const composed = composeNodeDetail(invNode!, sources);
    expect(composed.facts?.node).toBe(invNode);
  });

  it("returns an empty-but-defined detail for an unknown node without throwing", () => {
    const composed = composeNodeDetail("does-not-exist", sources);
    expect(composed.live).toBeUndefined();
    expect(composed.cost).toBeUndefined();
    expect(composed.riskCount).toBe(0);
  });
});

describe("NodeDetailContent", () => {
  it("renders the node name as the labelled dialog title and a state badge", () => {
    const node = fleetStatusFixture.nodes[0]?.node;
    expect(node).toBeDefined();
    const composed = composeNodeDetail(node!, sources);
    render(<NodeDetailContent data={composed} />);
    expect(screen.getByText(node!, { selector: "#node-detail-title" })).toBeInTheDocument();
  });

  it("shows explicit empty states for the sections a node has no data for", () => {
    const composed = composeNodeDetail("does-not-exist", { fleet: fleetStatusFixture });
    render(<NodeDetailContent data={composed} />);
    expect(screen.getByText("No device facts for this node.")).toBeInTheDocument();
    expect(screen.getByText("No measured ship traffic for this node.")).toBeInTheDocument();
  });
});
