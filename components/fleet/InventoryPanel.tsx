"use client";

import { useMemo } from "react";
import type { Inventory, InventoryNode } from "@/lib/hub/types";
import { useInventory, useHubStatus } from "@/lib/state/hooks";
import { Card, CardHeader, Skeleton, StaleNotice, EmptyState } from "./primitives";
import { formatAge, NO_DATA } from "./format";

// device_facts.kind groups every fact for rendering. We label each group and pin the
// common kinds to a stable order so a node's card always reads hardware -> os -> net ->
// runtime; any kind the hub introduces later still renders, appended after the known set.
const KIND_LABEL: Record<string, string> = {
  hw: "Hardware",
  os: "Operating system",
  net: "Network",
  runtime: "Runtime",
};

const KIND_ORDER = ["hw", "os", "net", "runtime"];

function kindLabel(kind: string): string {
  return KIND_LABEL[kind] ?? kind.charAt(0).toUpperCase() + kind.slice(1);
}

// "cpu_count" -> "Cpu count"; purely cosmetic, the raw key still drives identity/keys.
function humanizeKey(key: string): string {
  const spaced = key.replace(/_/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

interface FactRow {
  key: string;
  label: string;
  value: string;
}

interface KindGroup {
  kind: string;
  label: string;
  facts: FactRow[];
}

// Fold one node's flat fact map into kind-ordered groups, each sorted by key. Pure and
// exported so the grouping/ordering is unit-tested directly against the real payload.
export function groupFacts(node: InventoryNode): KindGroup[] {
  const byKind = new Map<string, FactRow[]>();
  for (const [key, fact] of Object.entries(node.facts)) {
    const list = byKind.get(fact.kind) ?? [];
    list.push({ key, label: humanizeKey(key), value: fact.value ?? NO_DATA });
    byKind.set(fact.kind, list);
  }

  const orderOf = (kind: string) => {
    const i = KIND_ORDER.indexOf(kind);
    return i === -1 ? KIND_ORDER.length : i;
  };

  return [...byKind.entries()]
    .map(([kind, facts]) => ({
      kind,
      label: kindLabel(kind),
      facts: facts.sort((a, b) => a.key.localeCompare(b.key)),
    }))
    .sort((a, b) => orderOf(a.kind) - orderOf(b.kind) || a.kind.localeCompare(b.kind));
}

function NodeFacts({ node }: { node: InventoryNode }) {
  const groups = useMemo(() => groupFacts(node), [node]);
  const factCount = Object.keys(node.facts).length;

  return (
    <div data-testid={`inventory-node-${node.node}`} className="px-4 py-3">
      <div className="flex items-baseline justify-between gap-3">
        <span className="truncate font-mono text-[13px] text-neutral-100">{node.node}</span>
        <span className="shrink-0 whitespace-nowrap text-[11px] text-neutral-500">
          {factCount} fact{factCount === 1 ? "" : "s"}
          {node.updated_s != null ? ` \u00b7 updated ${formatAge(node.updated_s)} ago` : ""}
        </span>
      </div>
      {groups.length === 0 ? (
        <p className="mt-2 text-xs text-neutral-500">No facts reported for this node.</p>
      ) : (
        <div className="mt-2 space-y-3">
          {groups.map((group) => (
            <div key={group.kind}>
              <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-neutral-500">
                {group.label}
              </div>
              <dl className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
                {group.facts.map((fact) => (
                  <div
                    key={fact.key}
                    data-testid={`inventory-fact-${node.node}-${fact.key}`}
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
      )}
    </div>
  );
}

export function InventoryPanelView({ inventory }: { inventory: Inventory }) {
  const nodes = useMemo(
    () => [...inventory.nodes].sort((a, b) => a.node.localeCompare(b.node)),
    [inventory.nodes],
  );

  if (nodes.length === 0) {
    return <EmptyState message="No device facts reported yet." className="h-32 w-full" />;
  }

  return (
    <div className="divide-y divide-neutral-800/60">
      {nodes.map((node) => (
        <NodeFacts key={node.node} node={node} />
      ))}
    </div>
  );
}

export function InventoryPanel() {
  const inventory = useInventory();
  const hub = useHubStatus();
  const stale = hub?.status === "down";

  const subtitle = useMemo(() => {
    if (!inventory) return "Loading\u2026";
    const n = inventory.nodes.length;
    if (n === 0) return "No facts reported";
    const facts = inventory.nodes.reduce((sum, node) => sum + Object.keys(node.facts).length, 0);
    return `${n} node${n === 1 ? "" : "s"} \u00b7 ${facts} fact${facts === 1 ? "" : "s"}`;
  }, [inventory]);

  return (
    <Card className="p-0" stale={stale}>
      <CardHeader title="Inventory" subtitle={subtitle} right={stale ? <StaleNotice /> : null} />
      <div className="mt-2 max-h-[28rem] overflow-y-auto pb-2">
        {inventory ? (
          <InventoryPanelView inventory={inventory} />
        ) : (
          <div className="space-y-2 px-4 pb-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full" />
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
