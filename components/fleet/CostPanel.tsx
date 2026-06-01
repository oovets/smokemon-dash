"use client";

import { useMemo } from "react";
import type { Cost, CostNode } from "@/lib/hub/types";
import { useCost, useHubStatus } from "@/lib/state/hooks";
import { Card, CardHeader, Skeleton, StaleNotice, EmptyState } from "./primitives";
import { formatBytes, formatCompact, formatUsd, NO_DATA } from "./format";

// Bar magnitude is the projected wire volume per day; before a node has enough
// observed span to project, the hub leaves *_per_day null and we fall back to the
// measured window bytes (matching ship_volume / the hub's own cost view).
function volumeOf(n: CostNode): number {
  return n.wire_bytes_per_day ?? n.wire_bytes;
}

// "what kind of data" labels (net_samples -> net), straight from the per-table breakdown.
function topLabel(n: CostNode): string {
  return n.top.map((t) => t.t.replace("_samples", "")).join(", ");
}

export function CostPanelView({ cost }: { cost: Cost }) {
  const rows = useMemo(
    () => [...cost.nodes].sort((a, b) => volumeOf(b) - volumeOf(a)),
    [cost.nodes],
  );
  const max = useMemo(() => Math.max(1, ...rows.map(volumeOf)), [rows]);

  if (rows.length === 0) {
    return <EmptyState message="No ship traffic measured yet." className="h-32 w-full" />;
  }

  return (
    <ul className="divide-y divide-neutral-800/60">
      {rows.map((n) => {
        const volume = volumeOf(n);
        const perDay = n.wire_bytes_per_day != null;
        const costVal = n.cost_per_day ?? n.cost_window;
        const rowsVal = n.rows_per_day ?? n.rows;
        const top = topLabel(n);
        const widthPct = Math.max(2, (100 * volume) / max);
        return (
          <li key={n.node} data-testid={`cost-row-${n.node}`} className="px-4 py-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="truncate font-mono text-[13px] text-neutral-100">{n.node}</span>
              <span className="shrink-0 tabular-nums text-xs text-neutral-300">
                {formatBytes(volume)}
                {perDay ? "/day" : ""}
              </span>
            </div>
            <div
              className="mt-1.5 h-2 w-full overflow-hidden rounded bg-neutral-800/60"
              role="img"
              aria-label={`${n.node} ship volume ${formatBytes(volume)}${perDay ? " per day" : ""}`}
            >
              <div className="h-2 rounded bg-sky-500/50" style={{ width: `${widthPct}%` }} />
            </div>
            <div className="mt-1 flex items-center justify-between gap-3 text-[11px] text-neutral-500">
              <span className="truncate">{top || NO_DATA}</span>
              <span className="shrink-0 whitespace-nowrap tabular-nums">
                {formatUsd(costVal)}
                {perDay ? "/day" : ""} {"\u00b7"} {formatCompact(rowsVal)} rows
                {perDay ? "/day" : ""}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function CostPanel() {
  const cost = useCost();
  const hub = useHubStatus();
  const stale = hub?.status === "down";

  const subtitle = useMemo(() => {
    if (!cost) return "Loading\u2026";
    if (cost.nodes.length === 0) return "No measured traffic";
    const n = cost.nodes.length;
    const total = formatUsd(cost.cost_per_day_total);
    return `${n} node${n === 1 ? "" : "s"} \u00b7 \u2248${total}/day @ $${cost.gb_rate}/GB`;
  }, [cost]);

  return (
    <Card className="p-0" stale={stale}>
      <CardHeader
        title="Ship cost"
        subtitle={subtitle}
        right={stale ? <StaleNotice /> : null}
      />
      <div className="mt-2 max-h-[28rem] overflow-y-auto pb-2">
        {cost ? (
          <CostPanelView cost={cost} />
        ) : (
          <div className="space-y-3 px-4 pb-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
