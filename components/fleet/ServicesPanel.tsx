"use client";

import { useMemo } from "react";
import type {
  Services,
  ServiceDocker,
  ServiceRedis,
  ServiceProc,
  ServiceStream,
} from "@/lib/hub/types";
import { useServices, useHubStatus } from "@/lib/state/hooks";
import { Card, CardHeader, Skeleton, StaleNotice, EmptyState } from "./primitives";
import { formatMs } from "./format";

// Integer-or-boolean flags ride the wire as 0/1 or true/false; fold to a plain boolean.
function truthy(v: number | boolean | null): boolean {
  return v === true || (typeof v === "number" && v > 0);
}

// One written status word per row (never color alone). "Bad"/"Down" float to the top so a
// problem reads immediately even in greyscale.
function StatusTag({ ok, label }: { ok: boolean; label: string }) {
  const cls = ok
    ? "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30"
    : "bg-red-500/15 text-red-300 ring-red-500/30";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${cls}`}
    >
      {label}
    </span>
  );
}

function Section({
  title,
  count,
  emptyHint,
  children,
}: {
  title: string;
  count: number;
  emptyHint: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="px-4 py-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-xs font-medium uppercase tracking-wide text-neutral-400">{title}</span>
        <span className="shrink-0 tabular-nums text-[11px] text-neutral-500">{count}</span>
      </div>
      {count === 0 ? (
        <p className="mt-1 text-xs text-neutral-600">{emptyHint}</p>
      ) : (
        <div className="mt-1.5 space-y-1">{children}</div>
      )}
    </div>
  );
}

function Row({
  testid,
  primary,
  node,
  meta,
  tag,
}: {
  testid: string;
  primary: string;
  node: string;
  meta?: string;
  tag: React.ReactNode;
}) {
  return (
    <div
      data-testid={testid}
      className="flex items-center justify-between gap-3 rounded-md bg-neutral-800/30 px-2.5 py-1.5"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="truncate font-mono text-[12px] text-neutral-100">{primary}</span>
          <span className="shrink-0 text-[11px] text-neutral-500">{node}</span>
        </div>
        {meta ? <p className="truncate text-[11px] text-neutral-500">{meta}</p> : null}
      </div>
      <div className="shrink-0">{tag}</div>
    </div>
  );
}

function dockerOk(c: ServiceDocker): boolean {
  return !c.bad && truthy(c.running);
}

function DockerRow({ c }: { c: ServiceDocker }) {
  const ok = dockerOk(c);
  const meta = [c.image, c.state, c.health ? `health ${c.health}` : null]
    .filter(Boolean)
    .join(" \u00b7 ");
  return (
    <Row
      testid={`service-docker-${c.node}-${c.name}`}
      primary={c.name}
      node={c.node}
      meta={meta || undefined}
      tag={<StatusTag ok={ok} label={c.bad ? "Bad" : truthy(c.running) ? "Running" : "Stopped"} />}
    />
  );
}

function RedisRow({ r }: { r: ServiceRedis }) {
  const ok = truthy(r.connected);
  const meta = [
    r.used_memory_mb != null ? `${r.used_memory_mb.toFixed(0)} MB` : null,
    r.connected_clients != null ? `${r.connected_clients} clients` : null,
    r.streams.length > 0 ? `${r.streams.length} stream${r.streams.length === 1 ? "" : "s"}` : null,
  ]
    .filter(Boolean)
    .join(" \u00b7 ");
  return (
    <Row
      testid={`service-redis-${r.node}-${r.instance}`}
      primary={r.instance}
      node={r.node}
      meta={meta || undefined}
      tag={<StatusTag ok={ok} label={ok ? "Connected" : "Down"} />}
    />
  );
}

function ProcRow({ p }: { p: ServiceProc }) {
  const ok = truthy(p.count);
  const meta = [
    p.count != null ? `${p.count} proc${p.count === 1 ? "" : "s"}` : null,
    p.cpu_pct != null ? `${p.cpu_pct.toFixed(0)}% cpu` : null,
    p.restarts != null ? `${p.restarts} restarts` : null,
  ]
    .filter(Boolean)
    .join(" \u00b7 ");
  return (
    <Row
      testid={`service-proc-${p.node}-${p.label}`}
      primary={p.label}
      node={p.node}
      meta={meta || undefined}
      tag={<StatusTag ok={ok} label={ok ? "Up" : "Missing"} />}
    />
  );
}

function StreamRow({ s }: { s: ServiceStream }) {
  const ok = truthy(s.ok);
  const meta = [s.status ? `status ${s.status}` : null, `rtt ${formatMs(s.latency_ms)}`]
    .filter(Boolean)
    .join(" \u00b7 ");
  return (
    <Row
      testid={`service-stream-${s.node}-${s.url}`}
      primary={s.url}
      node={s.node}
      meta={meta || undefined}
      tag={<StatusTag ok={ok} label={ok ? "OK" : "Failing"} />}
    />
  );
}

export function totalServices(services: Services): number {
  return (
    services.docker.length +
    services.docker_down.length +
    services.redis.length +
    services.procs.length +
    services.streams.length
  );
}

export function ServicesPanelView({ services }: { services: Services }) {
  const total = useMemo(() => totalServices(services), [services]);

  if (total === 0) {
    return (
      <EmptyState
        message="No services reported by any node yet."
        className="h-32 w-full"
      />
    );
  }

  return (
    <div className="divide-y divide-neutral-800/60">
      {services.docker_down.length > 0 ? (
        <div className="px-4 py-2.5">
          <div className="text-xs font-medium uppercase tracking-wide text-neutral-400">
            Docker daemon down
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {services.docker_down.map((node) => (
              <span
                key={node}
                data-testid={`service-docker-down-${node}`}
                className="inline-flex items-center rounded-full bg-red-500/15 px-2 py-0.5 font-mono text-[11px] text-red-300 ring-1 ring-inset ring-red-500/30"
              >
                {node}
              </span>
            ))}
          </div>
        </div>
      ) : null}
      <Section title="Containers" count={services.docker.length} emptyHint="No containers reported.">
        {services.docker.map((c) => (
          <DockerRow key={`${c.node}-${c.name}`} c={c} />
        ))}
      </Section>
      <Section title="Redis" count={services.redis.length} emptyHint="No Redis instances reported.">
        {services.redis.map((r) => (
          <RedisRow key={`${r.node}-${r.instance}`} r={r} />
        ))}
      </Section>
      <Section title="Processes" count={services.procs.length} emptyHint="No watched processes.">
        {services.procs.map((p) => (
          <ProcRow key={`${p.node}-${p.label}`} p={p} />
        ))}
      </Section>
      <Section title="Stream probes" count={services.streams.length} emptyHint="No stream probes.">
        {services.streams.map((s) => (
          <StreamRow key={`${s.node}-${s.url}`} s={s} />
        ))}
      </Section>
    </div>
  );
}

export function ServicesPanel() {
  const services = useServices();
  const hub = useHubStatus();
  const stale = hub?.status === "down";

  const subtitle = useMemo(() => {
    if (!services) return "Loading\u2026";
    const total = totalServices(services);
    if (total === 0) return "Nothing reported";
    const down =
      services.docker_down.length +
      services.docker.filter((c) => c.bad || !truthy(c.running)).length +
      services.redis.filter((r) => !truthy(r.connected)).length +
      services.procs.filter((p) => !truthy(p.count)).length +
      services.streams.filter((s) => !truthy(s.ok)).length;
    return `${total} entit${total === 1 ? "y" : "ies"} \u00b7 ${down} need${down === 1 ? "s" : ""} attention`;
  }, [services]);

  return (
    <Card className="p-0" stale={stale}>
      <CardHeader title="Services" subtitle={subtitle} right={stale ? <StaleNotice /> : null} />
      <div className="mt-2 max-h-[28rem] overflow-y-auto pb-2">
        {services ? (
          <ServicesPanelView services={services} />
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

// Re-exported so the per-node detail drawer can reuse the same display logic.
export { DockerRow, RedisRow, ProcRow, StreamRow, dockerOk, truthy };
