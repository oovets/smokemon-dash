import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { InventoryPanelView, groupFacts } from "./InventoryPanel";
import { inventoryFixture } from "./test-fixtures";

describe("groupFacts", () => {
  it("groups the real facts by kind in a stable hw -> os -> net -> runtime order", () => {
    const node = inventoryFixture.nodes[0];
    expect(node).toBeDefined();
    const groups = groupFacts(node!);
    expect(groups.map((g) => g.kind)).toEqual(["hw", "os", "net", "runtime"]);
    // every captured fact lands in exactly one group
    const grouped = groups.reduce((sum, g) => sum + g.facts.length, 0);
    expect(grouped).toBe(Object.keys(node!.facts).length);
  });
});

describe("InventoryPanelView", () => {
  it("renders a labeled block per real node with its facts", () => {
    render(<InventoryPanelView inventory={inventoryFixture} />);
    const first = inventoryFixture.nodes[0];
    expect(screen.getByTestId(`inventory-node-${first?.node}`)).toBeInTheDocument();
    // a real captured fact value surfaces (arch = arm64 on this host)
    expect(screen.getByText("arm64")).toBeInTheDocument();
  });

  it("labels each fact group by kind, not color alone", () => {
    render(<InventoryPanelView inventory={inventoryFixture} />);
    expect(screen.getByText("Hardware")).toBeInTheDocument();
    expect(screen.getByText("Operating system")).toBeInTheDocument();
  });

  it("shows an explicit empty state when no facts are reported", () => {
    render(<InventoryPanelView inventory={{ ...inventoryFixture, nodes: [] }} />);
    expect(screen.getByText("No device facts reported yet.")).toBeInTheDocument();
  });
});
