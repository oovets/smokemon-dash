import { describe, it, expect, afterEach, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { createElement } from "react";
import { applyEvent, useHubStream } from "./useHubStream";
import type { FleetStatus } from "@/lib/hub/types";

const fleet: FleetStatus = {
  now: 1_000,
  stale_after_s: 60,
  counts: { healthy: 2, warn: 1, down: 0, stale: 0 },
  nodes: [
    {
      node: "edge-1",
      state: "healthy",
      rtt_ms: 12.5,
      loss_pct: 0,
      cpu: 10,
      mem: 40,
      temp: 50,
      age_s: 3,
    },
  ],
};

describe("applyEvent", () => {
  it("writes a valid frame into the cache under [eventName]", () => {
    const qc = new QueryClient();
    const applied = applyEvent(qc, "fleet-status", JSON.stringify(fleet));
    expect(applied).toBe(true);
    expect(qc.getQueryData(["fleet-status"])).toEqual(fleet);
  });

  it("unwraps and stores the spark wrapper as-is (wrapper kept in cache)", () => {
    const qc = new QueryClient();
    const wrapper = { spark: { "edge-1": [1, null, 3] } };
    expect(applyEvent(qc, "spark", JSON.stringify(wrapper))).toBe(true);
    expect(qc.getQueryData(["spark"])).toEqual(wrapper);
  });

  it("validates hub-status", () => {
    const qc = new QueryClient();
    const payload = { status: "down", ts: 42 };
    expect(applyEvent(qc, "hub-status", JSON.stringify(payload))).toBe(true);
    expect(qc.getQueryData(["hub-status"])).toEqual(payload);
  });

  it("drops malformed JSON without writing or throwing", () => {
    const qc = new QueryClient();
    expect(applyEvent(qc, "fleet-status", "{not json")).toBe(false);
    expect(qc.getQueryData(["fleet-status"])).toBeUndefined();
  });

  it("drops schema-invalid frames", () => {
    const qc = new QueryClient();
    expect(applyEvent(qc, "fleet-status", JSON.stringify({ bogus: true }))).toBe(false);
    expect(qc.getQueryData(["fleet-status"])).toBeUndefined();
  });

  it("ignores unknown event names", () => {
    const qc = new QueryClient();
    expect(applyEvent(qc, "not-an-event", JSON.stringify({ a: 1 }))).toBe(false);
  });
});

// --- Bridge integration test with a stubbed EventSource ---------------------

type Listener = (e: MessageEvent) => void;

class StubEventSource {
  static instances: StubEventSource[] = [];
  readonly url: string;
  closed = false;
  private listeners = new Map<string, Set<Listener>>();

  constructor(url: string) {
    this.url = url;
    StubEventSource.instances.push(this);
  }

  addEventListener(type: string, fn: Listener): void {
    const set = this.listeners.get(type) ?? new Set<Listener>();
    set.add(fn);
    this.listeners.set(type, set);
  }

  removeEventListener(type: string, fn: Listener): void {
    this.listeners.get(type)?.delete(fn);
  }

  close(): void {
    this.closed = true;
  }

  emit(type: string, data: string): void {
    for (const fn of this.listeners.get(type) ?? []) {
      fn({ data } as MessageEvent);
    }
  }

  listenerCount(type: string): number {
    return this.listeners.get(type)?.size ?? 0;
  }
}

afterEach(() => {
  StubEventSource.instances = [];
  vi.unstubAllGlobals();
});

describe("useHubStream", () => {
  function setup() {
    vi.stubGlobal("EventSource", StubEventSource);
    const qc = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: qc }, children);
    const rendered = renderHook(() => useHubStream(), { wrapper });
    const es = StubEventSource.instances.at(-1);
    if (!es) throw new Error("EventSource was not constructed");
    return { qc, es, rendered };
  }

  it("opens exactly one EventSource against /events", () => {
    const { es } = setup();
    expect(StubEventSource.instances).toHaveLength(1);
    expect(es.url).toBe("/events");
  });

  it("routes a fleet-status frame into the cache", () => {
    const { qc, es } = setup();
    es.emit("fleet-status", JSON.stringify(fleet));
    expect(qc.getQueryData(["fleet-status"])).toEqual(fleet);
  });

  it("closes the connection and removes listeners on unmount", () => {
    const { es, rendered } = setup();
    expect(es.listenerCount("fleet-status")).toBe(1);
    rendered.unmount();
    expect(es.closed).toBe(true);
    expect(es.listenerCount("fleet-status")).toBe(0);
  });
});
