import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { LogsPanelView, visibleRows } from "./LogsPanel";
import { logsFixture } from "./test-fixtures";

describe("visibleRows", () => {
  it("orders the real rows newest-first and caps the rendered count", () => {
    const rows = visibleRows(logsFixture);
    expect(rows.length).toBe(Math.min(logsFixture.rows.length, 100));
    for (let i = 1; i < rows.length; i += 1) {
      expect(rows[i - 1]!.ts).toBeGreaterThanOrEqual(rows[i]!.ts);
    }
  });
});

describe("LogsPanelView", () => {
  it("renders the real captured events with node, label and detail", () => {
    render(<LogsPanelView logs={logsFixture} />);
    // The real fixture carries a probe-crash error and an http-error warning on mac-local.
    expect(screen.getByText("probe-crash")).toBeInTheDocument();
    expect(screen.getByText("http-error")).toBeInTheDocument();
    expect(screen.getAllByText("mac-local").length).toBeGreaterThan(0);
  });

  it("communicates severity with a written label, not color alone", () => {
    render(<LogsPanelView logs={logsFixture} />);
    // sev 3 -> Critical, sev 2 -> Warn in the real fixture.
    expect(screen.getByText("Critical")).toBeInTheDocument();
    expect(screen.getByText("Warn")).toBeInTheDocument();
  });

  it("shows an explicit empty state when the window has no elevated events", () => {
    render(<LogsPanelView logs={{ ...logsFixture, rows: [] }} />);
    expect(screen.getByText("No elevated events in the window.")).toBeInTheDocument();
  });
});
