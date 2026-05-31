import "server-only";
import type { ZodType } from "zod";

export class HubError extends Error {
  constructor(message: string, override readonly cause?: unknown) {
    super(message);
    this.name = "HubError";
  }
}

export function hubBaseUrl(): string {
  return process.env.SMOKEMON_HUB_API ?? "http://127.0.0.1:8765";
}

export async function fetchHub<T>(
  path: string,
  schema: ZodType<T>,
  base: string = hubBaseUrl(),
  timeoutMs = 4000,
): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(base + path, { signal: ctrl.signal, cache: "no-store" });
    if (!res.ok) throw new HubError(`hub ${path} -> HTTP ${res.status}`);
    const json = await res.json();
    const parsed = schema.safeParse(json);
    if (!parsed.success) throw new HubError(`hub ${path} failed validation`, parsed.error);
    return parsed.data;
  } catch (e) {
    if (e instanceof HubError) throw e;
    throw new HubError(`hub ${path} request failed`, e);
  } finally {
    clearTimeout(timer);
  }
}
