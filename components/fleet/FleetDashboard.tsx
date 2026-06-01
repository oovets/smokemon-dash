"use client";

import { useUiStore, type ViewMode } from "@/lib/state/ui";
import { useHubStream } from "@/lib/state/useHubStream";
import { HubBanner } from "./HubBanner";
import { KpiRow } from "./KpiRow";
import { IngestRateChart } from "./IngestRateChart";
import { Heatmap } from "./Heatmap";
import { NodeTable } from "./NodeTable";
import { RisksPanel } from "./RisksPanel";
import { CostPanel } from "./CostPanel";
import { InventoryPanel } from "./InventoryPanel";
import { ServicesPanel } from "./ServicesPanel";
import { NetworkAppsPanel } from "./NetworkAppsPanel";
import { LogsPanel } from "./LogsPanel";
import { FleetNetwork } from "./FleetNetwork";
import { NodeDetailDrawer } from "./NodeDetailDrawer";

const VIEW_OPTIONS: { value: ViewMode; label: string }[] = [
  { value: "ops", label: "Ops" },
  { value: "network", label: "Network" },
];

// Segmented Ops/Network control, bound directly to the shared UI store.
function ViewToggle() {
  const viewMode = useUiStore((s) => s.viewMode);
  const setViewMode = useUiStore((s) => s.setViewMode);

  return (
    <div
      role="radiogroup"
      aria-label="View mode"
      className="inline-flex rounded-lg border border-neutral-800 bg-neutral-900 p-0.5"
    >
      {VIEW_OPTIONS.map((opt) => {
        const active = viewMode === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setViewMode(opt.value)}
            className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
              active ? "bg-neutral-700 text-neutral-50" : "text-neutral-400 hover:text-neutral-200"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function FleetDashboard() {
  // The single SSE connection for the whole app. Mounted exactly once here and
  // is the sole writer of the Query cache; every panel below reads from it.
  useHubStream();

  const viewMode = useUiStore((s) => s.viewMode);

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100">
      <header className="sticky top-0 z-10 border-b border-neutral-800 bg-neutral-950/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-baseline gap-2">
            <h1 className="text-lg font-semibold tracking-tight text-neutral-50">Smokemon</h1>
            <span className="text-sm text-neutral-500">Fleet overview</span>
          </div>
          <div className="flex items-center gap-3">
            <HubBanner />
            <ViewToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">
        <div className="space-y-4">
          <KpiRow />

          {viewMode === "ops" ? (
            <>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <IngestRateChart />
                <Heatmap />
              </div>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <RisksPanel />
                <CostPanel />
              </div>
              <NodeTable />
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <ServicesPanel />
                <LogsPanel />
              </div>
              <InventoryPanel />
            </>
          ) : (
            <>
              <FleetNetwork />
              <NetworkAppsPanel />
            </>
          )}
        </div>
      </main>

      <NodeDetailDrawer />
    </div>
  );
}
