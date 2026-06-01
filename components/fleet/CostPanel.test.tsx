import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { CostPanelView } from "./CostPanel";
import { costFixture } from "./test-fixtures";
import { formatUsd } from "./format";

describe("formatUsd", () => {
  it("keeps four decimals for sub-dollar costs and two above", () => {
    expect(formatUsd(0.0006)).toBe("$0.0006");
    expect(formatUsd(12.5)).toBe("$12.50");
    expect(formatUsd(0)).toBe("$0");
    expect(formatUsd(null)).toBe("\u2014");
  });
});

describe("CostPanelView", () => {
  it("renders one row per real node from the cost fixture", () => {
    const { container } = render(<CostPanelView cost={costFixture} />);
    const rows = container.querySelectorAll("li");
    expect(rows).toHaveLength(costFixture.nodes.length);
    const firstNode = costFixture.nodes[0];
    expect(screen.getByTestId(`cost-row-${firstNode?.node}`)).toBeInTheDocument();
  });

  it("shows an explicit empty state when no traffic is measured", () => {
    render(<CostPanelView cost={{ ...costFixture, nodes: [] }} />);
    expect(screen.getByText("No ship traffic measured yet.")).toBeInTheDocument();
  });
});
