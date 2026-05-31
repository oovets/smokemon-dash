import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { NodeTableView } from "./NodeTable";
import { nodesDetailFixture, sparkFixture } from "./test-fixtures";

describe("NodeTableView", () => {
  it("renders one row per real node from nodes-detail", () => {
    const { container } = render(
      <NodeTableView nodes={nodesDetailFixture.nodes} spark={sparkFixture.spark} />,
    );
    const rows = container.querySelectorAll("tbody tr");
    expect(rows).toHaveLength(nodesDetailFixture.nodes.length);
    expect(screen.getByText("n15")).toBeInTheDocument();
  });

  it("sorts the worst node to the top (n15 has 100% loss)", () => {
    const { container } = render(
      <NodeTableView nodes={nodesDetailFixture.nodes} spark={sparkFixture.spark} />,
    );
    const firstCell = container.querySelector("tbody tr td");
    expect(firstCell?.textContent).toContain("n15");
  });

  it("shows no sparkline svg when the spark map is empty (real captured state)", () => {
    expect(Object.keys(sparkFixture.spark)).toHaveLength(0);
    const { container } = render(
      <NodeTableView nodes={nodesDetailFixture.nodes} spark={sparkFixture.spark} />,
    );
    expect(container.querySelector("tbody svg")).toBeNull();
  });

  it("renders a real per-node spark line when a series is present", () => {
    const series = { "n15": [10, 20, 15, 30, 25] };
    const { container } = render(
      <NodeTableView nodes={nodesDetailFixture.nodes} spark={series} />,
    );
    expect(container.querySelector("tbody svg")).toBeTruthy();
  });
});
