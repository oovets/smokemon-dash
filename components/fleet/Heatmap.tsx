"use client";

import { useMemo } from "react";
import { Group } from "@visx/group";
import { HeatmapRect } from "@visx/heatmap";
import { scaleLinear } from "@visx/scale";
import { ParentSize } from "@visx/responsive";
import type { Heatmap as HeatmapData } from "@/lib/hub/types";
import type { HeatmapMetric } from "@/lib/state/ui";
import { useUiStore } from "@/lib/state/ui";
import { useHeatmap, useHubStatus } from "@/lib/state/hooks";
import { Card, CardHeader, Skeleton, StaleNotice, EmptyState } from "./primitives";

const NULL_COLOR = "#1f2937"; // muted slate for "no data" cells.

const METRIC_LABEL: Record<HeatmapMetric, string> = {
  loss: "Loss",
  rtt: "RTT",
  bw: "Bandwidth",
};

// Low -> high color stops per metric. Loss/RTT read "good -> bad"; bandwidth is
// a neutral intensity ramp (more traffic = brighter), not a health judgement.
const METRIC_RANGE: Record<HeatmapMetric, [string, string, string]> = {
  loss: ["#16a34a", "#f59e0b", "#dc2626"],
  rtt: ["#16a34a", "#f59e0b", "#dc2626"],
  bw: ["#0c4a6e", "#0ea5e9", "#7dd3fc"],
};

interface ColumnDatum {
  bins: (number | null)[];
}

export function HeatmapView({
  heatmap,
  width,
  cellHeight = 14,
  labelWidth = 132,
}: {
  heatmap: HeatmapData;
  width: number;
  cellHeight?: number;
  labelWidth?: number;
}) {
  const rowEntries = useMemo(() => Object.entries(heatmap.nodes), [heatmap.nodes]);
  const rows = rowEntries.length;
  const cols = heatmap.hours.length;

  const { min, max } = useMemo(() => {
    let lo = Infinity;
    let hi = -Infinity;
    for (const [, values] of rowEntries) {
      for (const v of values) {
        if (v === null) continue;
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
    }
    return { min: lo, max: hi };
  }, [rowEntries]);

  if (rows === 0 || cols === 0 || !Number.isFinite(min)) {
    return <EmptyState message="No heatmap data yet." className="h-40 w-full" />;
  }

  const gridW = Math.max(0, width - labelWidth);
  const cellW = cols > 0 ? gridW / cols : 0;
  const totalH = rows * cellHeight;

  const lo = min;
  const hi = max === min ? min + 1 : max;
  const range = METRIC_RANGE[heatmap.metric];
  const color = scaleLinear<string>({
    domain: [lo, (lo + hi) / 2, hi],
    range,
  });

  const columns: ColumnDatum[] = heatmap.hours.map((_, h) => ({
    bins: rowEntries.map(([, values]) => values[h] ?? null),
  }));

  return (
    <svg width={width} height={totalH} role="img" aria-label={`${METRIC_LABEL[heatmap.metric]} heatmap`}>
      <Group>
        {rowEntries.map(([node], r) => (
          <text
            key={node}
            data-row={node}
            x={labelWidth - 6}
            y={r * cellHeight + cellHeight / 2}
            textAnchor="end"
            dominantBaseline="middle"
            className="fill-neutral-400 font-mono"
            fontSize={9}
          >
            {node}
          </text>
        ))}
      </Group>
      <Group left={labelWidth}>
        <HeatmapRect<ColumnDatum, number | null>
          data={columns}
          bins={(column) => column.bins}
          count={(bin) => bin ?? 0}
          xScale={(columnIndex) => columnIndex * cellW}
          yScale={(rowIndex) => rowIndex * cellHeight}
          binWidth={cellW}
          binHeight={cellHeight}
          gap={1}
        >
          {(cells) =>
            cells.map((column) =>
              column.map((cell) => {
                const value = cell.bin;
                return (
                  <rect
                    key={`${cell.column}-${cell.row}`}
                    x={cell.x}
                    y={cell.y}
                    width={Math.max(0, cell.width)}
                    height={Math.max(0, cell.height)}
                    rx={1}
                    fill={value === null ? NULL_COLOR : color(value)}
                  />
                );
              }),
            )
          }
        </HeatmapRect>
      </Group>
    </svg>
  );
}

export function HeatmapMetricSelector({ className = "" }: { className?: string }) {
  const metric = useUiStore((s) => s.heatmapMetric);
  const setMetric = useUiStore((s) => s.setHeatmapMetric);
  const options: HeatmapMetric[] = ["loss", "rtt", "bw"];

  return (
    <div
      role="radiogroup"
      aria-label="Heatmap metric"
      className={`inline-flex rounded-lg border border-neutral-800 bg-neutral-900 p-0.5 ${className}`}
    >
      {options.map((opt) => {
        const active = metric === opt;
        return (
          <button
            key={opt}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setMetric(opt)}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              active
                ? "bg-neutral-700 text-neutral-50"
                : "text-neutral-400 hover:text-neutral-200"
            }`}
          >
            {METRIC_LABEL[opt]}
          </button>
        );
      })}
    </div>
  );
}

export function Heatmap() {
  const metric = useUiStore((s) => s.heatmapMetric);
  const data = useHeatmap(metric);
  const hub = useHubStatus();
  const stale = hub?.status === "down";

  return (
    <Card className="p-0" stale={stale}>
      <CardHeader
        title={`${METRIC_LABEL[metric]} by hour`}
        subtitle="Per-node, last 24h"
        right={
          <div className="flex items-center gap-2">
            {stale ? <StaleNotice /> : null}
            <HeatmapMetricSelector />
          </div>
        }
      />
      <div className="max-h-[28rem] overflow-y-auto px-3 pb-3 pt-2">
        {data ? (
          <ParentSize>
            {({ width }) => (width > 0 ? <HeatmapView heatmap={data} width={width} /> : null)}
          </ParentSize>
        ) : (
          <Skeleton className="h-64 w-full" />
        )}
      </div>
    </Card>
  );
}
