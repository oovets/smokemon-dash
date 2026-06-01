import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { RisksPanelView, foldIssues } from "./RisksPanel";
import { risksFixture } from "./test-fixtures";

describe("foldIssues", () => {
  it("folds the real incidents and anomalies into one ranked list", () => {
    const issues = foldIssues(risksFixture);
    expect(issues.length).toBe(
      risksFixture.clocks.length +
        risksFixture.alerts.length +
        risksFixture.incidents.length +
        risksFixture.anomalies.length,
    );
    // Worst-first: the severity-3 http-error incident outranks the severity-2 anomalies.
    expect(issues[0]?.category).toBe("incident");
    expect(issues[0]?.severity).toBe(3);
  });
});

describe("RisksPanelView", () => {
  it("renders a row per real issue with its node and kind", () => {
    render(<RisksPanelView risks={risksFixture} />);
    // The real fixture's incident is an http-error on mac-local.
    expect(screen.getAllByText("mac-local").length).toBeGreaterThan(0);
    expect(screen.getByText("http-error")).toBeInTheDocument();
  });

  it("communicates severity with a written label, not color alone", () => {
    render(<RisksPanelView risks={risksFixture} />);
    expect(screen.getAllByText("Critical").length).toBeGreaterThan(0);
  });

  it("shows an explicit empty state when nothing is failing", () => {
    const empty = { ...risksFixture, clocks: [], alerts: [], incidents: [], anomalies: [] };
    render(<RisksPanelView risks={empty} />);
    expect(screen.getByText("No active risks.")).toBeInTheDocument();
  });
});
