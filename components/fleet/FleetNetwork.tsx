"use client";

import { useMemo } from "react";
import { Group } from "@visx/group";
import { Line } from "@visx/shape";
import { scaleSqrt } from "@visx/scale";
import { ParentSize } from "@visx/responsive";
import type { FleetNode } from "@/lib/hub/types";
import { useFleetStatus, useNodesDetail, useHubStatus } from "@/lib/state/hooks";
import { useUiStore } from "@/lib/state/ui";
import { STATE_META, STATE_ORDER, STATE_SEVERITY } from "./state";
import { Card, CardHeader, Skeleton, StaleNotice } from "./primitives";
import { formatMs, formatPct } from "./format";

// @visx/network is not installed; the fleet topology is a simple star
// (hub -> every node), so a deterministic phyllotaxis (sunflower) layout drawn
// with @visx/group + @visx/shape reads better than a physics sim for 100+
// nodes and stays trivially testable. Each glyph is a real node colored by
// state and sized by RTT.
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const MIN_R = 2.5;
const MAX_R = 7;

interface Placed {
  node: FleetNode;
  x: number;
  y: number;
  r: number;
}

function placeNodes(nodes: readonly FleetNode[], cx: number, cy: number, spread: number): Placed[] {
  // Draw the most urgent states last so they paint on top.
  const ordered = [...nodes].sort(
    (a, b) => STATE_SEVERITY[b.state] - STATE_SEVERITY[a.state],
  );
  const n = ordered.length;

  const rtts = ordered
    .map((d) => d.rtt_ms)
    .filter((v): v is number => v !== null && Number.isFinite(v));
  const maxRtt = rtts.length > 0 ? Math.max(...rtts) : 0;
  const size = scaleSqrt<number>({
    domain: [0, maxRtt > 0 ? maxRtt : 1],
    range: [MIN_R, MAX_R],
  });

  return ordered.map((node, i) => {
    const radius = spread * Math.sqrt((i + 0.5) / n);
    const angle = i * GOLDEN_ANGLE;
    return {
      node,
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
      r: node.rtt_ms === null ? MIN_R : size(node.rtt_ms),
    };
  });
}

export function FleetNetworkView({
  nodes,
  width,
  height,
  onSelect,
}: {
  nodes: readonly FleetNode[];
  width: number;
  height: number;
  onSelect?: (node: string) => void;
}) {
  const cx = width / 2;
  const cy = height / 2;
  const spread = Math.max(0, Math.min(width, height) / 2 - MAX_R - 4);

  const placed = useMemo(() => placeNodes(nodes, cx, cy, spread), [nodes, cx, cy, spread]);

  if (width <= 0 || height <= 0) return null;
  if (nodes.length === 0) {
    return (
      <svg width={width} height={height} role="img" aria-label="Fleet network">
        <text x={cx} y={cy} textAnchor="middle" className="fill-neutral-500" fontSize={13}>
          No nodes reporting.
        </text>
      </svg>
    );
  }

  return (
    <svg width={width} height={height} role="img" aria-label="Fleet network topology">
      <Group>
        {placed.map((p) => (
          <Line
            key={`edge-${p.node.node}`}
            from={{ x: cx, y: cy }}
            to={{ x: p.x, y: p.y }}
            stroke={STATE_META[p.node.state].color}
            strokeWidth={0.5}
            strokeOpacity={0.12}
          />
        ))}
        {placed.map((p) => {
          const meta = STATE_META[p.node.state];
          // State is never color-only: every glyph carries a screen-reader
          // <title>, and non-healthy states also render their letter glyph so
          // the state is legible without color (and in greyscale). Healthy is
          // the quiet default, so its letter is omitted to avoid clutter.
          const showLetter = p.node.state !== "healthy";
          return (
            <g
              key={p.node.node}
              data-node={p.node.node}
              data-state={p.node.state}
              onClick={onSelect ? () => onSelect(p.node.node) : undefined}
              style={onSelect ? { cursor: "pointer" } : undefined}
            >
              <title>{`${p.node.node}: ${meta.label} (${formatMs(p.node.rtt_ms)}, loss ${formatPct(p.node.loss_pct)})`}</title>
              <circle
                cx={p.x}
                cy={p.y}
                r={p.r}
                fill={meta.color}
                fillOpacity={0.85}
                stroke="#0a0a0a"
                strokeWidth={0.5}
              />
              {showLetter ? (
                <text
                  x={p.x}
                  y={p.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={Math.max(6, p.r * 1.5)}
                  fontWeight={700}
                  fill="#0a0a0a"
                  aria-hidden
                  data-letter={meta.letter}
                  style={{ pointerEvents: "none" }}
                >
                  {meta.letter}
                </text>
              ) : null}
            </g>
          );
        })}
        <circle cx={cx} cy={cy} r={11} fill="#0f172a" stroke="#475569" strokeWidth={1.5} />
        <text
          x={cx}
          y={cy}
          textAnchor="middle"
          dominantBaseline="middle"
          className="fill-neutral-300 font-medium"
          fontSize={9}
        >
          hub
        </text>
      </Group>
    </svg>
  );
}

function StateLegend({ nodes }: { nodes: readonly FleetNode[] }) {
  const counts = STATE_ORDER.map((state) => ({
    state,
    count: nodes.filter((n) => n.state === state).length,
  }));
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {counts.map(({ state, count }) => {
        const meta = STATE_META[state];
        return (
          <span key={state} className="inline-flex items-center gap-1.5 text-xs text-neutral-400">
            <span aria-hidden className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
            {meta.label}
            <span className="tabular-nums text-neutral-300">{count}</span>
          </span>
        );
      })}
    </div>
  );
}

export function FleetNetwork() {
  const detail = useNodesDetail();
  const fleet = useFleetStatus();
  const hub = useHubStatus();
  const openNodeDetail = useUiStore((s) => s.openNodeDetail);
  const stale = hub?.status === "down";

  const nodes: FleetNode[] | undefined = detail?.nodes ?? fleet?.nodes;

  return (
    <Card className="p-0" stale={stale}>
      <CardHeader
        title="Fleet topology"
        subtitle={"Hub \u2192 nodes \u00b7 size = RTT, color = state"}
        right={stale ? <StaleNotice /> : null}
      />
      <div className="px-4 pb-2 pt-1">
        {nodes ? <StateLegend nodes={nodes} /> : <Skeleton className="h-4 w-64" />}
      </div>
      <div className="px-2 pb-3">
        <div className="h-[28rem] w-full">
          {nodes ? (
            <ParentSize>
              {({ width, height }) =>
                width > 0 && height > 0 ? (
                  <FleetNetworkView
                    nodes={nodes}
                    width={width}
                    height={height}
                    onSelect={openNodeDetail}
                  />
                ) : null
              }
            </ParentSize>
          ) : (
            <Skeleton className="h-full w-full" />
          )}
        </div>
      </div>
    </Card>
  );
}
