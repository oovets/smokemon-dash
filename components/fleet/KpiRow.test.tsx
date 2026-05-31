import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { KpiRowView } from "./KpiRow";
import { fleetStatusFixture } from "./test-fixtures";

describe("KpiRowView", () => {
  it("renders the real per-state counts from fleet-status", () => {
    render(<KpiRowView counts={fleetStatusFixture.counts} />);
    // The captured fleet is entirely stale (126 nodes).
    expect(fleetStatusFixture.counts.stale).toBe(126);
    expect(screen.getByText("126")).toBeInTheDocument();
    expect(screen.getByText("Stale")).toBeInTheDocument();
    expect(screen.getByText("Healthy")).toBeInTheDocument();
  });

  it("does not fabricate a per-state trend line (no real series exists)", () => {
    const { container } = render(<KpiRowView counts={fleetStatusFixture.counts} />);
    expect(container.querySelector("svg")).toBeNull();
  });
});
