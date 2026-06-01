import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ServicesPanelView, totalServices } from "./ServicesPanel";
import { servicesFixture } from "./test-fixtures";

describe("totalServices", () => {
  it("counts zero entities for the real all-empty fixture on this host", () => {
    // The live hub on this host runs no docker/redis/procs/stream probes, so every list
    // is genuinely empty. We assert the real shape rather than fabricate service rows.
    expect(totalServices(servicesFixture)).toBe(0);
    expect(servicesFixture.docker).toEqual([]);
    expect(servicesFixture.redis).toEqual([]);
    expect(servicesFixture.procs).toEqual([]);
    expect(servicesFixture.streams).toEqual([]);
  });
});

describe("ServicesPanelView", () => {
  it("shows an explicit empty state when no node reports any service", () => {
    render(<ServicesPanelView services={servicesFixture} />);
    expect(screen.getByText("No services reported by any node yet.")).toBeInTheDocument();
  });

  it("does not render a fabricated service row for the empty fixture", () => {
    const { container } = render(<ServicesPanelView services={servicesFixture} />);
    expect(container.querySelectorAll('[data-testid^="service-"]')).toHaveLength(0);
  });
});
