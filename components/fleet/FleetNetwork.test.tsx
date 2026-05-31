import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { FleetNetworkView } from "./FleetNetwork";
import { fleetStatusFixture } from "./test-fixtures";

describe("FleetNetworkView", () => {
  it("renders one glyph per real fleet node plus a central hub", () => {
    const { container } = render(
      <FleetNetworkView nodes={fleetStatusFixture.nodes} width={600} height={600} />,
    );
    expect(container.querySelectorAll("[data-node]")).toHaveLength(
      fleetStatusFixture.nodes.length,
    );
    expect(container.querySelector('[data-node="world"]')).toBeTruthy();
    expect(screen.getByText("hub")).toBeInTheDocument();
  });

  it("colors glyphs by real node state via the data-state attribute", () => {
    const { container } = render(
      <FleetNetworkView nodes={fleetStatusFixture.nodes} width={600} height={600} />,
    );
    const staleGlyphs = container.querySelectorAll('[data-state="stale"]');
    // The captured fleet is entirely stale.
    expect(staleGlyphs.length).toBe(fleetStatusFixture.nodes.length);
  });
});
