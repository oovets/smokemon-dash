"use client";

import { useMemo } from "react";
import { AreaClosed } from "@visx/shape";
import { scaleLinear } from "@visx/scale";
import type { Network, NetworkApp } from "@/lib/hub/types";
import { useNetwork, useHubStatus } from "@/lib/state/hooks";
import { Card, CardHeader, Skeleton, StaleNotice, EmptyState } from "./primitives";
import { formatBytesPerSec } from "./format";

// A tiny filled area of one app's bytes/s series. Genuine visx area over the bucket grid;
// returns null below two points so an app with a single observed bucket shows its number
// without a misleading flat fill.
function AreaSpark({
  series,
  width,
  height,
  max,
  color = "#38bdf8",
}: {
  series: number[];
  width: number;
  height: number;
  max: number;
  color?: string;
}) {
  if (width <= 0 || height <= 0 || series.length < 2) return null;
  const x = scaleLinear<number>({ domain: [0, series.length - 1], range: [0, width] });
  const y = scaleLinear<number>({ domain: [0, Math.max(1, max)], range: [height, 1] });
  return (
    <svg width={width} height={height} role="img" aria-label="throughput trend" className="block">
      <AreaClosed<number>
        data={series}
        x={(_d, i) => x(i)}
        y={(d) => y(d)}
        yScale={y}
        fill={color}
        fillOpacity={0.18}
        stroke={color}
        strokeWidth={1.25}
      />
    </svg>
  );
}

// Largest single-bucket throughput across an app's own + (when present) contributing-node
// series. Drives a per-app y-scale so each area uses its full height.
function appPeak(app: NetworkApp): number {
  return app.series.reduce((m, v) => (v > m ? v : m), 0);
}

function topContributors(app: NetworkApp): string {
  if (!app.nodes || app.nodes.length === 0) return "";
  return app.nodes
    .slice(0, 3)
    .map((n) => `${n.node} ${formatBytesPerSec(n.total)}`)
    .join(" \u00b7 ");
}

export function busiestApps(network: Network): NetworkApp[] {
  // The hub already returns apps busiest-first and capped; we re-sort defensively and keep
  // the cap explicit so the rendered row count stays bounded regardless of payload size.
  return [...network.apps].sort((a, b) => b.total - a.total).slice(0, 16);
}

export function NetworkAppsPanelView({ network }: { network: Network }) {
  const apps = useMemo(() => busiestApps(network), [network]);

  if (apps.length === 0) {
    const hours = network.hours;
    return (
      <EmptyState
        message={`No application throughput observed in the last ${hours}h.`}
        className="h-40 w-full"
      />
    );
  }

  return (
    <ul className="divide-y divide-neutral-800/60">
      {apps.map((app) => {
        const peak = appPeak(app);
        const contributors = topContributors(app);
        return (
          <li key={app.port} data-testid={`network-app-${app.port}`} className="px-4 py-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <div className="flex items-baseline gap-2">
                <span className="truncate font-mono text-[13px] text-neutral-100">{app.app}</span>
                <span className="rounded bg-neutral-800 px-1.5 py-0.5 font-mono text-[11px] text-neutral-400">
                  :{app.port}
                </span>
              </div>
              <span className="shrink-0 tabular-nums text-xs text-neutral-300">
                {formatBytesPerSec(app.total)}
              </span>
            </div>
            <div className="mt-1.5 h-10 w-full">
              <AreaSpark series={app.series} width={520} height={40} max={peak} />
            </div>
            {contributors ? (
              <p className="mt-1 truncate text-[11px] text-neutral-500">{contributors}</p>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export function NetworkAppsPanel() {
  const network = useNetwork();
  const hub = useHubStatus();
  const stale = hub?.status === "down";

  const subtitle = useMemo(() => {
    if (!network) return "Loading\u2026";
    if (network.apps.length === 0) return `No traffic in ${network.hours}h window`;
    const total = network.apps.reduce((sum, a) => sum + a.total, 0);
    const n = network.apps.length;
    return `${n} app${n === 1 ? "" : "s"} \u00b7 ${formatBytesPerSec(total)} total`;
  }, [network]);

  return (
    <Card className="p-0" stale={stale}>
      <CardHeader
        title="Application throughput"
        subtitle={subtitle}
        right={stale ? <StaleNotice /> : null}
      />
      <div className="mt-2 max-h-[28rem] overflow-y-auto pb-2">
        {network ? (
          <NetworkAppsPanelView network={network} />
        ) : (
          <div className="space-y-3 px-4 pb-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
