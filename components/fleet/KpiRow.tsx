"use client";

import type { FleetStatus } from "@/lib/hub/types";
import { useFleetStatus, useHubStatus } from "@/lib/state/hooks";
import { STATE_META, STATE_ORDER } from "./state";
import { Card, Skeleton, StaleNotice } from "./primitives";

// NOTE ON TRENDS: the hub exposes only the *current* per-state counts in
// FleetStatus.counts. There is no per-state historical series anywhere in the
// feed, so these cards intentionally omit a sparkline rather than fabricate a
// trend line. Activity-over-time lives in IngestRateChart, which has a real
// series. This keeps the KPI row honest: it shows exactly what is measured.

export function KpiRowView({
  counts,
  stale = false,
}: {
  counts: FleetStatus["counts"];
  stale?: boolean;
}) {
  const total = STATE_ORDER.reduce((sum, s) => sum + counts[s], 0);

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {STATE_ORDER.map((state) => {
        const meta = STATE_META[state];
        const count = counts[state];
        const share = total > 0 ? Math.round((count / total) * 100) : 0;
        return (
          <Card key={state} stale={stale} className="p-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-300">
                <span aria-hidden className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                {meta.label}
              </span>
              <span className="text-[10px] font-medium tabular-nums text-neutral-500">
                {total > 0 ? `${share}%` : ""}
              </span>
            </div>
            <div
              className="mt-2 text-3xl font-semibold tabular-nums tracking-tight"
              style={{ color: meta.color }}
            >
              {count}
            </div>
            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-neutral-800">
              <div
                className="h-full rounded-full"
                style={{ width: `${share}%`, backgroundColor: meta.color }}
              />
            </div>
          </Card>
        );
      })}
    </div>
  );
}

export function KpiRowSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {STATE_ORDER.map((s) => (
        <Card key={s} className="p-4">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="mt-3 h-8 w-12" />
          <Skeleton className="mt-2 h-1 w-full" />
        </Card>
      ))}
    </div>
  );
}

export function KpiRow() {
  const fleet = useFleetStatus();
  const hub = useHubStatus();
  if (!fleet) return <KpiRowSkeleton />;
  return <KpiRowView counts={fleet.counts} stale={hub?.status === "down"} />;
}

// Small re-export so a page can surface a stale marker beside the row heading.
export { StaleNotice };
