import { describe, it, expect } from "vitest";
import { sseFrame, sseComment } from "./frame";

describe("sse frame", () => {
  it("formats a named event with JSON data on one data line", () => {
    expect(sseFrame("fleet-status", { n: 1 })).toBe('event: fleet-status\ndata: {"n":1}\n\n');
  });
  it("formats a heartbeat comment", () => {
    expect(sseComment("hb")).toBe(": hb\n\n");
  });
});
