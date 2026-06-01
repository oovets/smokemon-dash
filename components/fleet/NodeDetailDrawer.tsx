"use client";

import { useEffect, useMemo, useRef } from "react";
import type { ReactNode } from "react";
import { useUiStore } from "@/lib/state/ui";
import {
  useFleetStatus,
  useNodesDetail,
  useCost,
  useRisks,
  useInventory,
  useSpark,
  useHubStatus,
  useNodePorts,
} from "@/lib/state/hooks";
import type { Ports } from "@/lib/hub/types";
import { composeNodeDetail, type ComposedNodeDetail } from "./nodeDetail";
import { StateBadge } from "./state";
import { RisksPanelView } from "./RisksPanel";
import { groupFacts } from "./InventoryPanel";
import { Sparkline } from "./Sparkline";
import { StaleNotice, EmptyState, Skeleton } from "./primitives";
import {
  formatMs,
  formatPct,
  formatTemp,
  formatAge,
  formatBytes,
  formatUsd,
  formatCompact,
} from "./format";

const TITLE_ID = "node-detail-title";

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-lg border border-neutral-800 bg-neutral-900/60 px-3 py-2">
      <div className="text-[11px] uppercase tracking-wide text-neutral-500">{label}</div>
      <div className="mt-0.5 tabular-nums text-sm text-neutral-100">{value}</div>
    </div>
  );
}

function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-2 mt-5 flex items-baseline justify-between gap-3">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-neutral-400">{children}</h3>
      {right ? <span className="text-[11px] text-neutral-500">{right}</span> : null}
    </div>
  );
}

// The drawer body, split out so it stays a pure read of one composed node. Exported for tests.
export function NodeDetailContent({ data }: { data: ComposedNodeDetail }) {
  const { live, detail, cost, risks, facts, spark } = data;
  const state = live?.state ?? detail?.state;
  const factGroups = useMemo(() => (facts ? groupFacts(facts) : []), [facts]);

  return (
    <div>
      <div className="flex items-center gap-3">
        <span className="font-mono text-lg text-neutral-50" id={TITLE_ID}>
          {data.node}
        </span>
        {state ? <StateBadge state={state} /> : <span className="text-xs text-neutral-500">unknown state</span>}
      </div>

      <SectionTitle>Live</SectionTitle>
      {live || detail ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Stat label="RTT" value={formatMs((live ?? detail)?.rtt_ms ?? null)} />
          <Stat label="Loss" value={formatPct((live ?? detail)?.loss_pct ?? null)} />
          <Stat label="CPU" value={formatPct((live ?? detail)?.cpu ?? null)} />
          <Stat label="Mem" value={formatPct((live ?? detail)?.mem ?? null)} />
          <Stat label="Temp" value={formatTemp((live ?? detail)?.temp ?? null)} />
          <Stat label="Last seen" value={`${formatAge((live ?? detail)?.age_s ?? null)} ago`} />
        </div>
      ) : (
        <EmptyState message="No live metrics for this node." className="h-16 w-full" />
      )}

      <SectionTitle>Last 24h</SectionTitle>
      {detail ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Stat label="Uptime" value={formatPct(detail.uptime_pct, 1)} />
          <Stat label="RTT (24h)" value={formatMs(detail.rtt_ms_24h)} />
          <Stat label="Outage" value={formatPct(detail.outage_pct, 1)} />
        </div>
      ) : (
        <EmptyState message="No 24h aggregates for this node yet." className="h-16 w-full" />
      )}

      <SectionTitle>RTT trend</SectionTitle>
      {spark ? (
        <div className="rounded-lg border border-neutral-800 bg-neutral-900/60 p-3">
          <div className="h-12 w-full">
            <Sparkline data={spark} width={520} height={48} color="#38bdf8" />
          </div>
        </div>
      ) : (
        <EmptyState message="No sparkline series for this node." className="h-16 w-full" />
      )}

      <SectionTitle right={cost?.wire_bytes_per_day != null ? "projected /day" : "measured window"}>
        Ship cost
      </SectionTitle>
      {cost ? (
        <div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Stat
              label="Cost"
              value={`${formatUsd(cost.cost_per_day ?? cost.cost_window)}${cost.cost_per_day != null ? "/day" : ""}`}
            />
            <Stat
              label="Wire"
              value={`${formatBytes(cost.wire_bytes_per_day ?? cost.wire_bytes)}${cost.wire_bytes_per_day != null ? "/day" : ""}`}
            />
            <Stat
              label="Rows"
              value={`${formatCompact(cost.rows_per_day ?? cost.rows)}${cost.rows_per_day != null ? "/day" : ""}`}
            />
          </div>
          {cost.top.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {cost.top.map((t) => (
                <span
                  key={t.t}
                  className="inline-flex items-center gap-1 rounded bg-neutral-800 px-1.5 py-0.5 font-mono text-[11px] text-neutral-300"
                >
                  {t.t.replace("_samples", "")}
                  <span className="tabular-nums text-neutral-500">{formatCompact(t.n)}</span>
                </span>
              ))}
            </div>
          ) : null}
        </div>
      ) : (
        <EmptyState message="No measured ship traffic for this node." className="h-16 w-full" />
      )}

      <SectionTitle right={risks ? `${data.riskCount} active` : undefined}>Risks</SectionTitle>
      {risks ? (
        <div className="rounded-lg border border-neutral-800 bg-neutral-900/40">
          <RisksPanelView risks={risks} />
        </div>
      ) : (
        <EmptyState message="No risk feed loaded." className="h-16 w-full" />
      )}

      <SectionTitle>Inventory</SectionTitle>
      {facts && factGroups.length > 0 ? (
        <div className="space-y-3">
          {factGroups.map((group) => (
            <div key={group.kind}>
              <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-neutral-500">
                {group.label}
              </div>
              <dl className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
                {group.facts.map((fact) => (
                  <div
                    key={fact.key}
                    className="flex items-baseline justify-between gap-3 border-b border-neutral-800/40 py-0.5"
                  >
                    <dt className="shrink-0 text-xs text-neutral-400">{fact.label}</dt>
                    <dd className="min-w-0 truncate text-right font-mono text-xs text-neutral-200">
                      {fact.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState message="No device facts for this node." className="h-16 w-full" />
      )}
    </div>
  );
}

// One side of the ports snapshot (inbound listening or outbound remote). Each row is busiest-first
// as the hub returns it; bytes are the sum of sent+recv moved on that port in the latest sample.
function PortColumn({ label, rows }: { label: string; rows: Ports["listen"] }) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-[11px] font-medium uppercase tracking-wide text-neutral-500">
        <span>{label}</span>
        <span className="tabular-nums text-neutral-600">{rows.length}</span>
      </div>
      {rows.length === 0 ? (
        <p className="text-xs text-neutral-600">None</p>
      ) : (
        <ul className="divide-y divide-neutral-800/40">
          {rows.map((r, i) => (
            <li
              key={`${r.proto}-${r.port}-${i}`}
              className="flex items-baseline justify-between gap-3 py-0.5"
            >
              <span className="font-mono text-xs text-neutral-200">
                {r.proto}/{r.port}
              </span>
              <span className="shrink-0 whitespace-nowrap tabular-nums text-[11px] text-neutral-500">
                {r.conns} conn{r.conns === 1 ? "" : "s"} {"\u00b7"} {r.peers} peer
                {r.peers === 1 ? "" : "s"} {"\u00b7"} {formatBytes((r.bytes_sent ?? 0) + (r.bytes_recv ?? 0))}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Pure render of one node's ports snapshot. Exported so the empty/populated states are unit
// tested directly against the real captured fixture. `ts === null` is the genuine "probe not
// deployed / no samples yet" state - rendered as an explicit empty message, never dummy rows.
export function PortsView({ ports }: { ports: Ports }) {
  const { listen, out, ts } = ports;
  if (listen.length === 0 && out.length === 0) {
    return (
      <EmptyState
        message={
          ts == null
            ? "No port samples for this node yet (ports probe not deployed here)."
            : "No active ports in the latest sample."
        }
        className="h-16 w-full"
      />
    );
  }
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <PortColumn label="Inbound (listening)" rows={listen} />
      <PortColumn label="Outbound (remote)" rows={out} />
    </div>
  );
}

// The drawer's on-demand Ports section: fetches the selected node's ports via the BFF route only
// while the drawer is open (keyed by node), with a loading skeleton, an inline error that leaves
// the rest of the drawer usable, and the explicit empty state surfaced by PortsView.
export function NodePortsSection({ node }: { node: string }) {
  const { data, isLoading, isError } = useNodePorts(node);
  const right = data ? `${data.listen.length + data.out.length} ports` : undefined;

  return (
    <>
      <SectionTitle right={right}>Ports</SectionTitle>
      {isLoading ? (
        <div className="space-y-1.5">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-6 w-full" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-lg border border-red-900/50 bg-red-950/20 px-3 py-2 text-xs text-red-300">
          Could not load ports for this node. The rest of the drawer is unaffected.
        </div>
      ) : data ? (
        <PortsView ports={data} />
      ) : (
        <EmptyState message="No ports loaded for this node." className="h-16 w-full" />
      )}
    </>
  );
}

function focusable(root: HTMLElement | null): HTMLElement[] {
  if (!root) return [];
  return Array.from(
    root.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((el) => el.offsetParent !== null || el === document.activeElement);
}

// The mounted-while-open inner panel. Keyed by node in the parent so switching nodes remounts
// it and re-runs focus management. Handles Esc, focus trap, focus restore and body scroll lock.
function NodeDetailPanel({ node }: { node: string }) {
  const close = useUiStore((s) => s.closeNodeDetail);
  const fleet = useFleetStatus();
  const detail = useNodesDetail();
  const cost = useCost();
  const risks = useRisks();
  const inventory = useInventory();
  const spark = useSpark();
  const hub = useHubStatus();
  const stale = hub?.status === "down";

  const data = useMemo(
    () => composeNodeDetail(node, { fleet, detail, cost, risks, inventory, spark }),
    [node, fleet, detail, cost, risks, inventory, spark],
  );

  const panelRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close();
        return;
      }
      if (e.key === "Tab") {
        const items = focusable(panelRef.current);
        if (items.length === 0) return;
        const first = items[0]!;
        const last = items[items.length - 1]!;
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKeyDown, true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus?.();
    };
  }, [close]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Click-outside scrim: dismisses the drawer; aria-hidden so it is not a tab target. */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-[1px]"
        aria-hidden
        onClick={close}
        data-testid="node-detail-scrim"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={TITLE_ID}
        data-testid="node-detail-drawer"
        className="relative flex h-full w-full max-w-md flex-col border-l border-neutral-800 bg-neutral-950 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-neutral-800 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-neutral-200">Node detail</span>
            {stale ? <StaleNotice /> : null}
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={close}
            aria-label="Close node detail"
            className="rounded-md px-2 py-1 text-sm text-neutral-400 ring-1 ring-inset ring-neutral-800 hover:bg-neutral-800 hover:text-neutral-100"
          >
            Close
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          <NodeDetailContent data={data} />
          {/* Ports is the one hub source that needs a node param, so it is fetched on-demand
              here (not streamed) while the drawer is open, keyed by this node. */}
          <NodePortsSection node={node} />
        </div>
      </div>
    </div>
  );
}

// Reads the shared selection; mounts the panel only when a node is selected (keyed by node so
// a new selection cleanly remounts and refocuses). Any view can open it via openNodeDetail.
export function NodeDetailDrawer() {
  const node = useUiStore((s) => s.selectedNode);
  if (!node) return null;
  return <NodeDetailPanel key={node} node={node} />;
}
