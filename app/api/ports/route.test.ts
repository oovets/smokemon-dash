import { describe, it, expect } from "vitest";
import { GET } from "./route";

describe("GET /api/ports", () => {
  it("returns 400 with a node-required error when no node param is given", async () => {
    const res = await GET(new Request("http://localhost/api/ports"));
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error?: string };
    expect(body.error).toMatch(/node/);
  });
});
