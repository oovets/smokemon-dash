import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { getRuntime, __resetRuntimeForTests } from "./runtime";
import type { Source } from "./sources";
import { z } from "zod";

const S: Source[] = [
  { event: "fleet-status", path: "/api/fleet-status", intervalMs: 5000, schema: z.object({ v: z.number() }) },
];

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  __resetRuntimeForTests();
  vi.useRealTimers();
});

describe("runtime singleton", () => {
  it("returns the same instance on repeated calls", () => {
    const a = getRuntime({ sources: S, fetcher: async () => ({ v: 1 }) });
    const b = getRuntime();
    expect(b).toBe(a);
  });
  it("polls via the injected fetcher and broadcasts to clients", async () => {
    const rt = getRuntime({ sources: S, fetcher: async () => ({ v: 42 }) });
    const sink = vi.fn();
    rt.broadcaster.addClient(sink);
    await vi.advanceTimersByTimeAsync(0);
    expect(sink).toHaveBeenCalledWith("fleet-status", { v: 42 });
  });
});
