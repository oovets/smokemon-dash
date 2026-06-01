"use client";

import { useMemo } from "react";
import type { FleetNode } from "@/lib/hub/types";
import { useFleetStatus, useNodesDetail, useSpark, useHubStatus } from "@/lib/state/hooks";
import { useUiStore } from "@/lib/state/ui";
import { STATE_META, STATE_SEVERITY, StateBadge } from "./state";
import { Card, CardHeader, Skeleton, StaleNotice } from "./primitives";
import { Sparkline } from "./Sparkline";
import { formatMs, formatPct, formatTemp, formatAge, NO_DATA } from "./format";

// nodes-detail extends fleet-status nodes with uptime_pct; either source is
// accepted so the table renders from whatever has arrived first.
export type NodeRow = FleetNode & { uptime_pct?: number | null };

function sortRows(nodes: readonly NodeRow[]): NodeRow[] {
  return [...nodes].sort((a, b) => {
    const sev = STATE_SEVERITY[a.state] - STATE_SEVERITY[b.state];
    if (sev !== 0) return sev;
    // Within a state, surface the worst loss, then slowest rtt.
    const loss = (b.loss_pct ?? -1) - (a.loss_pct ?? -1);
    if (loss !== 0) return loss;
    return (b.rtt_ms ?? -1) - (a.rtt_ms ?? -1);
  });
}

function Metric({ children }: { children: React.ReactNode }) {
  return <td className="px-3 py-2 text-right tabular-nums text-neutral-300">{children}</td>;
}

// Per-row trend: render the real spark series when one exists with enough
// defined points, otherwise an explicit dash. Sparkline returns null for
// missing/flat-too-short data, which collapses to the dash here.
function TrendCell({ series, color }: { series?: (number | null)[]; color: string }) {
  const line = series ? <Sparkline data={series} width={72} height={18} color={color} /> : null;
  return (
    <td className="px-3 py-2">
      <div className="ml-auto flex h-5 w-20 items-center justify-end">
        {line ?? <span className="text-xs text-neutral-600">{NO_DATA}</span>}
      </div>
    </td>
  );
}

export function NodeTableView({
  nodes,
  spark,
  onSelect,
}: {
  nodes: readonly NodeRow[];
  spark?: Record<string, (number | null)[]>;
  onSelect?: (node: string) => void;
}) {
  const rows = useMemo(() => sortRows(nodes), [nodes]);

  if (rows.length === 0) {
    return (
      <div className="px-4 py-10 text-center text-sm text-neutral-500">No nodes reporting.</div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-neutral-800 text-left text-xs font-medium text-neutral-400">
            <th className="px-3 py-2 font-medium">Node</th>
            <th className="px-3 py-2 font-medium">State</th>
            <th className="px-3 py-2 text-right font-medium">RTT</th>
            <th className="px-3 py-2 text-right font-medium">Loss</th>
            <th className="px-3 py-2 text-right font-medium">CPU</th>
            <th className="px-3 py-2 text-right font-medium">Mem</th>
            <th className="px-3 py-2 text-right font-medium">Temp</th>
            <th className="px-3 py-2 text-right font-medium">Uptime</th>
            <th className="px-3 py-2 text-right font-medium">Age</th>
            <th className="px-3 py-2 text-right font-medium">Trend</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((n) => {
            const meta = STATE_META[n.state];
            const series = spark?.[n.node];
            return (
              <tr
                key={n.node}
                data-testid={`node-row-${n.node}`}
                className="border-b border-neutral-800/60 last:border-0 hover:bg-neutral-800/30"
              >
                <td className="px-3 py-2 font-medium text-neutral-100">
                  {onSelect ? (
                    <button
                      type="button"
                      onClick={() => onSelect(n.node)}
                      aria-label={`Open detail for ${n.node}`}
                      className="rounded font-mono text-[13px] text-sky-300 underline-offset-2 hover:underline focus:outline-none focus-visible:ring-1 focus-visible:ring-sky-500"
                    >
                      {n.node}
                    </button>
                  ) : (
                    <span className="font-mono text-[13px]">{n.node}</span>
                  )}
                </td>
                <td className="px-3 py-2">
                  <StateBadge state={n.state} />
                </td>
                <Metric>{formatMs(n.rtt_ms)}</Metric>
                <Metric>{formatPct(n.loss_pct)}</Metric>
                <Metric>{formatPct(n.cpu)}</Metric>
                <Metric>{formatPct(n.mem)}</Metric>
                <Metric>{formatTemp(n.temp)}</Metric>
                <Metric>
                  {n.uptime_pct === undefined ? NO_DATA : formatPct(n.uptime_pct, 1)}
                </Metric>
                <Metric>{formatAge(n.age_s)}</Metric>
                <TrendCell series={series} color={meta.color} />
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function NodeTable() {
  const detail = useNodesDetail();
  const fleet = useFleetStatus();
  const spark = useSpark();
  const hub = useHubStatus();
  const openNodeDetail = useUiStore((s) => s.openNodeDetail);
  const stale = hub?.status === "down";

  const nodes: NodeRow[] | undefined = detail?.nodes ?? fleet?.nodes;
  const count = nodes?.length;

  return (
    <Card className="p-0" stale={stale}>
      <CardHeader
        title="Nodes"
        subtitle={count !== undefined ? `${count} monitored` : "Loading\u2026"}
        right={stale ? <StaleNotice /> : null}
      />
      <div className="mt-2">
        {nodes ? (
          <NodeTableView nodes={nodes} spark={spark} onSelect={openNodeDetail} />
        ) : (
          <div className="space-y-2 px-4 pb-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-7 w-full" />
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
