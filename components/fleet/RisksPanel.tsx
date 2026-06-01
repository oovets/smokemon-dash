"use client";

import { useMemo } from "react";
import type { Risks } from "@/lib/hub/types";
import { useRisks, useHubStatus } from "@/lib/state/hooks";
import { Card, CardHeader, Skeleton, StaleNotice, EmptyState } from "./primitives";
import { formatAge } from "./format";

// The hub's severity scale is 1..3. Severity is never carried by color alone: each
// level has a written label and a short letter glyph so the feed stays legible in
// greyscale and for color-blind users, matching the node-state badges.
type Sev = 1 | 2 | 3;

interface SevMeta {
  label: string;
  letter: string;
  badgeClass: string;
  rank: number; // higher = more urgent, used for worst-first sorting
}

const SEV_META: Record<Sev, SevMeta> = {
  3: {
    label: "Critical",
    letter: "C",
    badgeClass: "bg-red-500/15 text-red-300 ring-1 ring-inset ring-red-500/30",
    rank: 3,
  },
  2: {
    label: "Warn",
    letter: "W",
    badgeClass: "bg-amber-500/15 text-amber-300 ring-1 ring-inset ring-amber-500/30",
    rank: 2,
  },
  1: {
    label: "Watch",
    letter: "?",
    badgeClass: "bg-sky-500/15 text-sky-300 ring-1 ring-inset ring-sky-500/30",
    rank: 1,
  },
};

function sevMeta(severity: number): SevMeta {
  return SEV_META[(severity >= 3 ? 3 : severity <= 1 ? 1 : 2) as Sev];
}

type Category = "clock" | "alert" | "incident" | "anomaly";

const CATEGORY_LABEL: Record<Category, string> = {
  clock: "Clock",
  alert: "Alert",
  incident: "Incident",
  anomaly: "Anomaly",
};

export interface RiskIssue {
  id: string;
  node: string;
  severity: number;
  category: Category;
  kind: string;
  detail: string;
  when: string;
  // Absolute epoch used only for stable secondary ordering (newest first).
  sortTs: number;
}

// Fold every clock / alert / incident / anomaly into one ranked issue list, mirroring
// how the hub's own risk tab presents the feed. Pure and exported so the ordering is
// unit-tested directly against the real captured payload.
export function foldIssues(risks: Risks): RiskIssue[] {
  const now = risks.now;
  const ago = (ts: number) => `${formatAge(Math.max(0, now - ts))} ago`;
  const issues: RiskIssue[] = [];

  risks.clocks.forEach((c, i) => {
    issues.push({
      id: `clock-${c.node}-${c.kind}-${i}`,
      node: c.node,
      severity: c.severity,
      category: "clock",
      kind: c.kind,
      detail: c.detail,
      when: c.eta_s != null ? `in ${formatAge(c.eta_s)}` : "\u2014",
      sortTs: now,
    });
  });

  risks.alerts.forEach((a, i) => {
    const head = [a.label, a.summary ?? a.detail].filter(Boolean).join(" \u00b7 ");
    issues.push({
      id: `alert-${a.node}-${a.kind}-${i}`,
      node: a.node,
      severity: a.severity,
      category: "alert",
      kind: a.kind,
      detail: a.muted ? `${head} (muted)` : head,
      when: a.since_s != null ? ago(now - a.since_s) : "\u2014",
      sortTs: now,
    });
  });

  risks.incidents.forEach((inc, i) => {
    issues.push({
      id: `incident-${inc.node}-${inc.klass}-${inc.start}-${i}`,
      node: inc.node,
      severity: inc.severity,
      category: "incident",
      kind: inc.klass,
      detail: [inc.scope, inc.detail].filter(Boolean).join(" \u00b7 "),
      when: ago(inc.start),
      sortTs: inc.start,
    });
  });

  risks.anomalies.forEach((a, i) => {
    issues.push({
      id: `anomaly-${a.node}-${a.ts}-${i}`,
      node: a.node,
      severity: a.severity,
      category: "anomaly",
      kind: "anomaly",
      detail: a.detail,
      when: ago(a.ts),
      sortTs: a.ts,
    });
  });

  // Worst-first: highest severity, then most recent.
  return issues.sort(
    (a, b) => sevMeta(b.severity).rank - sevMeta(a.severity).rank || b.sortTs - a.sortTs,
  );
}

function SevBadge({ severity }: { severity: number }) {
  const meta = sevMeta(severity);
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${meta.badgeClass}`}
    >
      <span aria-hidden className="font-mono text-[10px] leading-none">
        {meta.letter}
      </span>
      <span>{meta.label}</span>
    </span>
  );
}

export function RisksPanelView({ risks }: { risks: Risks }) {
  const issues = useMemo(() => foldIssues(risks), [risks]);

  if (issues.length === 0) {
    return <EmptyState message="No active risks." className="h-40 w-full" />;
  }

  return (
    <ul className="divide-y divide-neutral-800/60">
      {issues.map((issue) => (
        <li
          key={issue.id}
          data-testid={`risk-${issue.category}`}
          className="flex items-start gap-3 px-4 py-2.5 hover:bg-neutral-800/30"
        >
          <SevBadge severity={issue.severity} />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-[13px] text-neutral-100">{issue.node}</span>
              <span className="text-[11px] uppercase tracking-wide text-neutral-500">
                {CATEGORY_LABEL[issue.category]}
              </span>
              <span className="rounded bg-neutral-800 px-1.5 py-0.5 font-mono text-[11px] text-neutral-300">
                {issue.kind}
              </span>
            </div>
            {issue.detail ? (
              <p className="mt-0.5 truncate text-xs text-neutral-400">{issue.detail}</p>
            ) : null}
          </div>
          <span className="shrink-0 whitespace-nowrap text-xs tabular-nums text-neutral-500">
            {issue.when}
          </span>
        </li>
      ))}
    </ul>
  );
}

function severityCounts(risks: Risks) {
  const all = [
    ...risks.clocks,
    ...risks.alerts,
    ...risks.incidents,
    ...risks.anomalies,
  ];
  let crit = 0;
  let warn = 0;
  let watch = 0;
  for (const x of all) {
    const rank = sevMeta(x.severity).rank;
    if (rank === 3) crit += 1;
    else if (rank === 2) warn += 1;
    else watch += 1;
  }
  return { crit, warn, watch, total: all.length };
}

export function RisksPanel() {
  const risks = useRisks();
  const hub = useHubStatus();
  const stale = hub?.status === "down";

  const subtitle = useMemo(() => {
    if (!risks) return "Loading\u2026";
    const { crit, warn, watch, total } = severityCounts(risks);
    if (total === 0) return "Nothing failing";
    return `${crit} critical \u00b7 ${warn} warn \u00b7 ${watch} watch`;
  }, [risks]);

  return (
    <Card className="p-0" stale={stale}>
      <CardHeader
        title="Risks"
        subtitle={subtitle}
        right={stale ? <StaleNotice /> : null}
      />
      <div className="mt-2 max-h-[28rem] overflow-y-auto pb-2">
        {risks ? (
          <RisksPanelView risks={risks} />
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
