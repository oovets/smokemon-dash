import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { StateBadge, STATE_SEVERITY } from "./state";

describe("StateBadge", () => {
  it("communicates state with a written label, not color alone", () => {
    render(<StateBadge state="down" />);
    expect(screen.getByText("Down")).toBeInTheDocument();
  });
});

describe("STATE_SEVERITY", () => {
  it("ranks problems first: down < warn < stale < healthy", () => {
    expect(STATE_SEVERITY.down).toBeLessThan(STATE_SEVERITY.warn);
    expect(STATE_SEVERITY.warn).toBeLessThan(STATE_SEVERITY.stale);
    expect(STATE_SEVERITY.stale).toBeLessThan(STATE_SEVERITY.healthy);
  });
});
