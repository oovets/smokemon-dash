import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Poller } from "./poller";
import type { Source } from "./sources";
import { z } from "zod";

const S: Source[] = [
  { event: "fleet-status", path: "/api/fleet-status", intervalMs: 5000, schema: z.object({ v: z.number() }) },
];

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("Poller", () => {
  it("emits an event on first poll and again only when the value changes", async () => {
    let v = 1;
    const fetcher = vi.fn(async () => ({ v }));
    const events: Array<{ event: string; data: unknown }> = [];
    const p = new Poller(S, fetcher, (event, data) => events.push({ event, data }));
    p.start();
    await vi.advanceTimersByTimeAsync(0);          // immediate first poll
    expect(events).toContainEqual({ event: "fleet-status", data: { v: 1 } });

    await vi.advanceTimersByTimeAsync(5000);        // unchanged -> no new emit
    const count1 = events.filter((e) => e.event === "fleet-status").length;
    expect(count1).toBe(1);

    v = 2;
    await vi.advanceTimersByTimeAsync(5000);        // changed -> emit
    const count2 = events.filter((e) => e.event === "fleet-status").length;
    expect(count2).toBe(2);
    p.stop();
  });

  it("emits hub-status down on fetch failure and up on recovery", async () => {
    let ok = false;
    const fetcher = vi.fn(async () => { if (!ok) throw new Error("boom"); return { v: 1 }; });
    const events: Array<{ event: string; data: unknown }> = [];
    const p = new Poller(S, fetcher, (event, data) => events.push({ event, data }));
    p.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(events.some((e) => e.event === "hub-status" && (e.data as { status: string }).status === "down")).toBe(true);
    ok = true;
    await vi.advanceTimersByTimeAsync(5000);
    expect(events.some((e) => e.event === "hub-status" && (e.data as { status: string }).status === "up")).toBe(true);
    p.stop();
  });

  it("exposes last known value per event for replay", async () => {
    const fetcher = vi.fn(async () => ({ v: 7 }));
    const p = new Poller(S, fetcher, () => {});
    p.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(p.lastValues()["fleet-status"]).toEqual({ v: 7 });
    p.stop();
  });

  it("hub-status is primary-driven: a failing secondary does not flip status down, primary keeps emitting", async () => {
    const MS: Source[] = [
      { event: "fleet-status", path: "/api/fleet-status", intervalMs: 5000, schema: z.object({ v: z.number() }) },
      { event: "ingest-rate", path: "/api/ingest-rate", intervalMs: 5000, schema: z.object({ v: z.number() }) },
    ];
    const fetcher = vi.fn(async (src: Source) => {
      if (src.event === "ingest-rate") throw new Error("boom");
      return { v: 1 };
    });
    const events: Array<{ event: string; data: unknown }> = [];
    const p = new Poller(MS, fetcher, (event, data) => events.push({ event, data }), { primaryEvent: "fleet-status" });
    p.start();
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(5000);

    expect(events.some((e) => e.event === "hub-status" && (e.data as { status: string }).status === "down")).toBe(false);
    expect(events.some((e) => e.event === "hub-status" && (e.data as { status: string }).status === "up")).toBe(true);
    expect(events).toContainEqual({ event: "fleet-status", data: { v: 1 } });
    p.stop();
  });

  it("hub-status follows the primary source: primary failure -> down, recovery -> up", async () => {
    const MS: Source[] = [
      { event: "fleet-status", path: "/api/fleet-status", intervalMs: 5000, schema: z.object({ v: z.number() }) },
      { event: "ingest-rate", path: "/api/ingest-rate", intervalMs: 5000, schema: z.object({ v: z.number() }) },
    ];
    let fleetOk = false;
    const fetcher = vi.fn(async (src: Source) => {
      if (src.event === "fleet-status" && !fleetOk) throw new Error("boom");
      return { v: 1 };
    });
    const events: Array<{ event: string; data: unknown }> = [];
    const p = new Poller(MS, fetcher, (event, data) => events.push({ event, data }), { primaryEvent: "fleet-status" });
    p.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(events.some((e) => e.event === "hub-status" && (e.data as { status: string }).status === "down")).toBe(true);
    expect(events).toContainEqual({ event: "ingest-rate", data: { v: 1 } });

    fleetOk = true;
    await vi.advanceTimersByTimeAsync(5000);
    expect(events.some((e) => e.event === "hub-status" && (e.data as { status: string }).status === "up")).toBe(true);
    expect(events).toContainEqual({ event: "fleet-status", data: { v: 1 } });
    p.stop();
  });

  it("dedups hub-status: exactly one down across consecutive failures, then exactly one up on recovery", async () => {
    let ok = false;
    const fetcher = vi.fn(async () => { if (!ok) throw new Error("boom"); return { v: 1 }; });
    const events: Array<{ event: string; data: unknown }> = [];
    const p = new Poller(S, fetcher, (event, data) => events.push({ event, data }));
    p.start();
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(5000);
    await vi.advanceTimersByTimeAsync(5000);
    const downCount = events.filter((e) => e.event === "hub-status" && (e.data as { status: string }).status === "down").length;
    expect(downCount).toBe(1);

    ok = true;
    await vi.advanceTimersByTimeAsync(5000);
    const upCount = events.filter((e) => e.event === "hub-status" && (e.data as { status: string }).status === "up").length;
    expect(upCount).toBe(1);
    p.stop();
  });
});
