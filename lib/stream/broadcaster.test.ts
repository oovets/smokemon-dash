import { describe, it, expect, vi } from "vitest";
import { Broadcaster } from "./broadcaster";

describe("Broadcaster", () => {
  it("delivers broadcasts to all connected clients", () => {
    const b = new Broadcaster();
    const a = vi.fn();
    const c = vi.fn();
    b.addClient(a);
    b.addClient(c);
    b.broadcast("fleet-status", { n: 1 });
    expect(a).toHaveBeenCalledWith("fleet-status", { n: 1 });
    expect(c).toHaveBeenCalledWith("fleet-status", { n: 1 });
  });

  it("replays last-known values to a newly added client", () => {
    const b = new Broadcaster();
    b.broadcast("fleet-status", { n: 1 });
    b.broadcast("hub-status", { status: "up", ts: 1 });
    const late = vi.fn();
    b.addClient(late);
    expect(late).toHaveBeenCalledWith("fleet-status", { n: 1 });
    expect(late).toHaveBeenCalledWith("hub-status", { status: "up", ts: 1 });
  });

  it("stops delivering after unsubscribe", () => {
    const b = new Broadcaster();
    const a = vi.fn();
    const off = b.addClient(a)!;
    off();
    b.broadcast("fleet-status", { n: 2 });
    expect(a).not.toHaveBeenCalledWith("fleet-status", { n: 2 });
    expect(b.clientCount()).toBe(0);
  });

  it("drops a client whose sink throws, without affecting others", () => {
    const b = new Broadcaster();
    const bad = vi.fn(() => {
      throw new Error("boom");
    });
    const good = vi.fn();
    b.addClient(bad);
    b.addClient(good);
    b.broadcast("fleet-status", { n: 1 });
    expect(good).toHaveBeenCalledWith("fleet-status", { n: 1 });
    expect(b.clientCount()).toBe(1); // bad was dropped
  });

  it("enforces the max-clients cap by returning null", () => {
    const b = new Broadcaster({ maxClients: 1 });
    expect(b.addClient(vi.fn())).toBeTypeOf("function");
    expect(b.addClient(vi.fn())).toBeNull();
    expect(b.clientCount()).toBe(1);
  });

  it("reports capacity via isFull", () => {
    const b = new Broadcaster({ maxClients: 1 });
    expect(b.isFull()).toBe(false);
    b.addClient(vi.fn());
    expect(b.isFull()).toBe(true);
  });
});
