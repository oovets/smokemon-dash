"use client";

import { useHubStatus } from "@/lib/state/hooks";

// Connectivity banner for the hub SSE feed. Status is never communicated by
// color alone: each state carries a written label and a short letter glyph so
// it stays legible for color-blind users and in greyscale. `undefined` (no
// hub-status frame seen yet) renders a neutral "connecting" state rather than
// guessing up or down.
type Visual = {
  label: string;
  letter: string;
  dotClass: string;
  badgeClass: string;
};

const VISUALS: Record<"up" | "down" | "connecting", Visual> = {
  up: {
    label: "Hub connected",
    letter: "\u2191",
    dotClass: "bg-emerald-400",
    badgeClass: "bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-500/30",
  },
  down: {
    label: "Hub unreachable",
    letter: "\u2193",
    dotClass: "bg-red-400",
    badgeClass: "bg-red-500/15 text-red-300 ring-1 ring-inset ring-red-500/30",
  },
  connecting: {
    label: "Connecting\u2026",
    letter: "\u22ef",
    dotClass: "bg-neutral-400 animate-pulse",
    badgeClass: "bg-neutral-500/15 text-neutral-300 ring-1 ring-inset ring-neutral-500/30",
  },
};

function formatClock(ts: number): string {
  return new Date(ts).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function HubBanner() {
  const hub = useHubStatus();
  const key = hub?.status ?? "connecting";
  const v = VISUALS[key];

  return (
    <span
      role="status"
      aria-live="polite"
      data-testid="hub-banner"
      data-hub-status={key}
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${v.badgeClass}`}
    >
      <span aria-hidden className={`h-2 w-2 rounded-full ${v.dotClass}`} />
      <span aria-hidden className="font-mono text-[11px] leading-none">
        {v.letter}
      </span>
      <span>{v.label}</span>
      {hub ? (
        <span className="tabular-nums text-[11px] font-normal opacity-70">
          {`since ${formatClock(hub.ts)}`}
        </span>
      ) : null}
    </span>
  );
}
