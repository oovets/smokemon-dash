"use client";

import { useEffect } from "react";
import { QueryClient, useQueryClient } from "@tanstack/react-query";
import type { ZodType } from "zod";
import { EVENT_SCHEMAS, HubStatus, STREAM_EVENTS } from "./events";

// Every event we read off the wire, mapped to the schema that guards it. The
// query key for each event is simply [eventName].
const ALL_SCHEMAS: Record<string, ZodType<unknown>> = {
  ...EVENT_SCHEMAS,
  "hub-status": HubStatus,
};

const ALL_EVENTS: string[] = [...STREAM_EVENTS, "hub-status"];

// Pure, testable core: parse one raw SSE frame, validate it, and write it into
// the Query cache under [ev]. Returns whether the frame was applied. Malformed
// JSON or schema-mismatched frames are dropped silently (a bad frame must never
// poison the cache or throw out of an event handler).
export function applyEvent(qc: QueryClient, ev: string, rawData: string): boolean {
  const schema = ALL_SCHEMAS[ev];
  if (!schema) return false;

  let json: unknown;
  try {
    json = JSON.parse(rawData);
  } catch {
    return false;
  }

  const parsed = schema.safeParse(json);
  if (!parsed.success) return false;

  qc.setQueryData([ev], parsed.data);
  return true;
}

// Opens exactly one EventSource("/events") for the lifetime of the mounted tree
// and funnels every named event through applyEvent into the Query cache. This is
// the ONLY writer of these cache keys; read hooks never fetch. Listeners are
// removed and the connection is closed on unmount.
export function useHubStream(): void {
  const qc = useQueryClient();

  useEffect(() => {
    const es = new EventSource("/events");
    const handlers: Array<[string, (e: MessageEvent) => void]> = [];

    for (const ev of ALL_EVENTS) {
      const fn = (e: MessageEvent) => {
        applyEvent(qc, ev, String(e.data));
      };
      es.addEventListener(ev, fn);
      handlers.push([ev, fn]);
    }

    return () => {
      for (const [ev, fn] of handlers) es.removeEventListener(ev, fn);
      es.close();
    };
  }, [qc]);
}
