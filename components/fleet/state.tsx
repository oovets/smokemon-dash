import type { NodeState } from "@/lib/hub/types";

// Single source of truth for how each node state is presented. State is never
// communicated by color alone: every state carries a written label and a short
// letter glyph so the UI stays legible for color-blind users and in greyscale.
export interface StateMeta {
  label: string;
  letter: string;
  // Raw hex used inside SVG charts (network glyphs, legends).
  color: string;
  // Tailwind classes for the pill badge and the standalone dot.
  badgeClass: string;
  dotClass: string;
}

export const STATE_META: Record<NodeState, StateMeta> = {
  healthy: {
    label: "Healthy",
    letter: "H",
    color: "#34d399",
    badgeClass: "bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-500/30",
    dotClass: "bg-emerald-400",
  },
  warn: {
    label: "Warn",
    letter: "W",
    color: "#fbbf24",
    badgeClass: "bg-amber-500/15 text-amber-300 ring-1 ring-inset ring-amber-500/30",
    dotClass: "bg-amber-400",
  },
  down: {
    label: "Down",
    letter: "D",
    color: "#f87171",
    badgeClass: "bg-red-500/15 text-red-300 ring-1 ring-inset ring-red-500/30",
    dotClass: "bg-red-400",
  },
  stale: {
    label: "Stale",
    letter: "S",
    color: "#9ca3af",
    badgeClass: "bg-neutral-500/15 text-neutral-300 ring-1 ring-inset ring-neutral-500/30",
    dotClass: "bg-neutral-400",
  },
};

// The fixed presentation order for KPI cards / legends.
export const STATE_ORDER: NodeState[] = ["healthy", "warn", "down", "stale"];

// Lower number = more urgent. Used to sort the node table so problems float up.
export const STATE_SEVERITY: Record<NodeState, number> = {
  down: 0,
  warn: 1,
  stale: 2,
  healthy: 3,
};

export function StateBadge({ state, className = "" }: { state: NodeState; className?: string }) {
  const meta = STATE_META[state];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${meta.badgeClass} ${className}`}
    >
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      <span>{meta.label}</span>
    </span>
  );
}
