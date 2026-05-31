import { describe, it, expect, vi, afterEach } from "vitest";
import { fetchHub, HubError } from "./client";
import { FleetStatus } from "./schemas";
import fleetStatusFixture from "./__fixtures__/fleet-status.json";

afterEach(() => vi.restoreAllMocks());

describe("fetchHub", () => {
  it("returns parsed data on a valid response", async () => {
    vi.stubGlobal("fetch", vi.fn(async () =>
      new Response(JSON.stringify(fleetStatusFixture), { status: 200 })));
    const data = await fetchHub("/api/fleet-status", FleetStatus, "http://h:8765");
    expect(data.nodes).toEqual(fleetStatusFixture.nodes);
  });

  it("throws HubError on non-200", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("nope", { status: 500 })));
    await expect(fetchHub("/api/fleet-status", FleetStatus, "http://h:8765"))
      .rejects.toBeInstanceOf(HubError);
  });

  it("throws HubError when the body fails schema validation", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 200 })));
    await expect(fetchHub("/api/fleet-status", FleetStatus, "http://h:8765"))
      .rejects.toBeInstanceOf(HubError);
  });

  it("aborts and throws HubError on timeout", async () => {
    vi.stubGlobal("fetch", vi.fn((_u: string, init?: RequestInit) =>
      new Promise((_res, rej) => {
        init?.signal?.addEventListener("abort", () => rej(new DOMException("aborted", "AbortError")));
      })));
    await expect(fetchHub("/api/fleet-status", FleetStatus, "http://h:8765", 10))
      .rejects.toBeInstanceOf(HubError);
  });
});
