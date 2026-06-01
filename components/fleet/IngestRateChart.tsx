"use client";

import { Group } from "@visx/group";
import { AreaClosed, LinePath, Line } from "@visx/shape";
import { scaleLinear } from "@visx/scale";
import { LinearGradient } from "@visx/gradient";
import { ParentSize } from "@visx/responsive";
import type { IngestRate } from "@/lib/hub/types";
import { useIngestRate, useHubStatus } from "@/lib/state/hooks";
import { Card, CardHeader, Skeleton, StaleNotice } from "./primitives";
import { formatBytesPerSec, formatRate, formatBytes } from "./format";

interface Datum {
  i: number;
  bytes: number;
}

const MARGIN = { top: 8, right: 8, bottom: 8, left: 8 };

// Single definition of "idle": no wire bytes in any bucket. Used by the view
// (flat baseline vs area) and the container (the "Idle" pill) so they agree.
function isIdle(seriesBytes: readonly number[]): boolean {
  return seriesBytes.every((b) => b <= 0);
}

export function IngestRateChartView({
  data,
  width,
  height,
}: {
  data: IngestRate;
  width: number;
  height: number;
}) {
  const innerW = Math.max(0, width - MARGIN.left - MARGIN.right);
  const innerH = Math.max(0, height - MARGIN.top - MARGIN.bottom);

  const series: Datum[] = data.series_bytes.map((bytes, i) => ({ i, bytes }));
  const maxBytes = series.reduce((m, d) => Math.max(m, d.bytes), 0);
  const idle = isIdle(data.series_bytes);

  const x = scaleLinear<number>({
    domain: [0, Math.max(1, series.length - 1)],
    range: [0, innerW],
  });
  const y = scaleLinear<number>({
    // When idle (all zero) keep a stable domain so the baseline sits at the
    // bottom rather than collapsing or dividing by a zero range.
    domain: [0, idle ? 1 : maxBytes],
    range: [innerH, 0],
    nice: true,
  });

  return (
    <svg width={width} height={height} role="img" aria-label="Ingest rate over time">
      <LinearGradient id="ingest-fill" from="#38bdf8" fromOpacity={0.35} to="#38bdf8" toOpacity={0} />
      <Group left={MARGIN.left} top={MARGIN.top}>
        {idle ? (
          <Line
            from={{ x: 0, y: innerH - 0.5 }}
            to={{ x: innerW, y: innerH - 0.5 }}
            stroke="#475569"
            strokeWidth={1.5}
            strokeDasharray="4 4"
          />
        ) : (
          <>
            <AreaClosed<Datum>
              data={series}
              x={(d) => x(d.i)}
              y={(d) => y(d.bytes)}
              yScale={y}
              fill="url(#ingest-fill)"
              stroke="transparent"
            />
            <LinePath<Datum>
              data={series}
              x={(d) => x(d.i)}
              y={(d) => y(d.bytes)}
              stroke="#38bdf8"
              strokeWidth={1.75}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </>
        )}
      </Group>
    </svg>
  );
}

export function IngestRateChart() {
  const data = useIngestRate();
  const hub = useHubStatus();
  const stale = hub?.status === "down";

  if (!data) {
    return (
      <Card className="p-0">
        <CardHeader title="Ingest rate" subtitle="Wire throughput across the fleet" />
        <div className="px-4 pb-4 pt-3">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="mt-3 h-32 w-full" />
        </div>
      </Card>
    );
  }

  const idle = isIdle(data.series_bytes);

  return (
    <Card className="p-0" stale={stale}>
      <CardHeader
        title="Ingest rate"
        subtitle={`Last ${Math.round(data.window_s / 60)} min \u00b7 ${data.buckets} buckets`}
        right={stale ? <StaleNotice /> : null}
      />
      <div className="px-4 pt-2">
        <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
          <div>
            <div className="text-2xl font-semibold tabular-nums text-neutral-50">
              {formatBytesPerSec(data.bytes_per_s)}
            </div>
            <div className="text-xs text-neutral-400">wire throughput</div>
          </div>
          <div>
            <div className="text-lg font-medium tabular-nums text-neutral-200">
              {formatRate(data.rows_per_s)} rows/s
            </div>
            <div className="text-xs text-neutral-400">
              {formatBytes(data.total_wire_bytes)} total
            </div>
          </div>
          {idle ? (
            <span className="ml-auto rounded-full bg-neutral-800 px-2 py-0.5 text-xs font-medium text-neutral-400">
              Idle
            </span>
          ) : null}
        </div>
      </div>
      <div className="px-2 pb-3 pt-2">
        <div className="h-32 w-full">
          <ParentSize>
            {({ width, height }) =>
              width > 0 && height > 0 ? (
                <IngestRateChartView data={data} width={width} height={height} />
              ) : null
            }
          </ParentSize>
        </div>
      </div>
    </Card>
  );
}
