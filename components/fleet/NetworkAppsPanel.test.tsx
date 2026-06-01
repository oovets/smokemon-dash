import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { NetworkAppsPanelView, busiestApps } from "./NetworkAppsPanel";
import { networkFixture } from "./test-fixtures";

describe("busiestApps", () => {
  it("returns no apps for the real empty-traffic fixture on this host", () => {
    // No port_samples in the window on this single-node host, so apps is genuinely empty.
    expect(busiestApps(networkFixture)).toEqual([]);
    expect(networkFixture.apps).toEqual([]);
  });
});

describe("NetworkAppsPanelView", () => {
  it("shows an explicit, window-aware empty state when no app traffic was observed", () => {
    render(<NetworkAppsPanelView network={networkFixture} />);
    expect(
      screen.getByText(`No application throughput observed in the last ${networkFixture.hours}h.`),
    ).toBeInTheDocument();
  });

  it("does not render a fabricated app row for the empty fixture", () => {
    const { container } = render(<NetworkAppsPanelView network={networkFixture} />);
    expect(container.querySelectorAll('[data-testid^="network-app-"]')).toHaveLength(0);
  });
});
