"use client";

import { useMemo } from "react";
import type { Logs, LogRow } from "@/lib/hub/types";
import { useLogs, useHubStatus } from "@/lib/state/hooks";
import { Card, CardHeader, Skeleton, StaleNotice, EmptyState } from "./primitives";
import { formatAge } from "./format";

// Rendered-row cap: the hub already bounds the feed server-side (limit=200), but we cap what
// we paint so a busy fleet can never blow up the DOM. This keeps the panel's footprint fixed.
const MAX_ROWS = 100;

// The hub's 1..3 severity rank. As elsewhere, severity is never carried by color alone: each
// level gets a written label and a short letter glyph so the feed reads in greyscale.
interface SevMeta {
  label: string;
  letter: string;
  badgeClass: string;
}

const SEV_META: Record<1 | 2 | 3, SevMeta> = {
  3: { label: "Critical", letter: "C", badgeClass: "bg-red-500/15 text-red-300 ring-red-500/30" },
  2: { label: "Warn", letter: "W", badgeClass: "bg-amber-500/15 text-amber-300 ring-amber-500/30" },
  1: { label: "Watch", letter: "?", badgeClass: "bg-sky-500/15 text-sky-300 ring-sky-500/30" },
};

function sevMeta(sev: number): SevMeta {
  return SEV_META[(sev >= 3 ? 3 : sev <= 1 ? 1 : 2) as 1 | 2 | 3];
}

// A stable key for a row: kind + node + ts + label is unique enough for the newest-first feed.
function rowKey(row: LogRow, i: number): string {
  return `${row.kind}-${row.node ?? "fleet"}-${row.ts}-${row.label}-${i}`;
}

export function visibleRows(logs: Logs): LogRow[] {
  // Server returns newest-first; sort defensively by ts desc, then cap.
  return [...logs.rows].sort((a, b) => b.ts - a.ts).slice(0, MAX_ROWS);
}

function SevBadge({ sev }: { sev: number }) {
  const meta = sevMeta(sev);
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${meta.badgeClass}`}
    >
      <span aria-hidden className="font-mono text-[10px] leading-none">
        {meta.letter}
      </span>
      <span>{meta.label}</span>
    </span>
  );
}

export function LogsPanelView({ logs }: { logs: Logs }) {
  const now = logs.now;
  const rows = useMemo(() => visibleRows(logs), [logs]);

  if (rows.length === 0) {
    return <EmptyState message="No elevated events in the window." className="h-32 w-full" />;
  }

  return (
    <ul className="divide-y divide-neutral-800/60">
      {rows.map((row, i) => (
        <li
          key={rowKey(row, i)}
          data-testid={`log-row-${row.kind}`}
          className="flex items-start gap-3 px-4 py-2.5 hover:bg-neutral-800/30"
        >
          <SevBadge sev={row.sev} />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-[13px] text-neutral-100">{row.node ?? "fleet"}</span>
              <span className="text-[11px] uppercase tracking-wide text-neutral-500">
                {row.kind === "log" ? "Log" : row.source || "event"}
              </span>
              {row.label ? (
                <span className="rounded bg-neutral-800 px-1.5 py-0.5 font-mono text-[11px] text-neutral-300">
                  {row.label}
                </span>
              ) : null}
            </div>
            {row.detail ? (
              <p className="mt-0.5 truncate font-mono text-[11px] text-neutral-400">{row.detail}</p>
            ) : null}
          </div>
          <span className="shrink-0 whitespace-nowrap text-xs tabular-nums text-neutral-500">
            {formatAge(Math.max(0, now - row.ts))} ago
          </span>
        </li>
      ))}
    </ul>
  );
}

export function LogsPanel() {
  const logs = useLogs();
  const hub = useHubStatus();
  const stale = hub?.status === "down";

  const subtitle = useMemo(() => {
    if (!logs) return "Loading\u2026";
    const total = logs.rows.length;
    if (total === 0) return "Nothing elevated";
    const shown = Math.min(total, MAX_ROWS);
    const capped = total > MAX_ROWS ? ` of ${total}` : "";
    return `${shown}${capped} event${shown === 1 ? "" : "s"} \u00b7 ${logs.severity}, ${logs.hours}h`;
  }, [logs]);

  return (
    <Card className="p-0" stale={stale}>
      <CardHeader title="Event log" subtitle={subtitle} right={stale ? <StaleNotice /> : null} />
      <div className="mt-2 max-h-[28rem] overflow-y-auto pb-2">
        {logs ? (
          <LogsPanelView logs={logs} />
        ) : (
          <div className="space-y-2 px-4 pb-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full" />
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
