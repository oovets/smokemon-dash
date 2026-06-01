import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { PortsView, NodePortsSection } from "./NodeDetailDrawer";
import { portsFixture } from "./test-fixtures";

afterEach(() => vi.restoreAllMocks());

function withClient(ui: ReactNode) {
  // retries off so the error path resolves immediately instead of backing off.
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{ui}</QueryClientProvider>;
}

describe("PortsView", () => {
  it("renders the real empty state when the node reports no ports", () => {
    // The captured fixture is the genuine state on this host: ts === null, no rows. We assert the
    // real empty state and deliberately do NOT fabricate rows (real data only - the ports probe
    // is not deployed here, so there is genuinely nothing to list).
    expect(portsFixture.ts).toBeNull();
    expect(portsFixture.listen.length + portsFixture.out.length).toBe(0);
    render(<PortsView ports={portsFixture} />);
    expect(
      screen.getByText(/No port samples for this node yet/),
    ).toBeInTheDocument();
  });
});

describe("NodePortsSection", () => {
  it("fetches the node's ports and renders the real empty state", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify(portsFixture), { status: 200 })),
    );
    render(withClient(<NodePortsSection node="mac-local" />));
    expect(await screen.findByText(/No port samples for this node yet/)).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(
      "/api/ports?node=mac-local",
      expect.objectContaining({ cache: "no-store" }),
    );
  });

  it("shows an inline error (drawer stays usable) when the fetch fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("nope", { status: 502 })));
    render(withClient(<NodePortsSection node="mac-local" />));
    expect(await screen.findByText(/Could not load ports for this node/)).toBeInTheDocument();
  });
});
