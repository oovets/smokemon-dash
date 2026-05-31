import type { ReactNode } from "react";

// Lightweight, dark-friendly surface primitives. No shadcn/ui is present in
// this checkout, so these provide a small, consistent visual vocabulary
// (card, heading, skeleton, stale banner) shared by every fleet view.

export function Card({
  children,
  className = "",
  stale = false,
}: {
  children: ReactNode;
  className?: string;
  stale?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border border-neutral-800 bg-neutral-900/60 shadow-sm backdrop-blur-sm transition-opacity ${
        stale ? "opacity-60" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  right,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 px-4 pt-4">
      <div className="min-w-0">
        <h3 className="truncate text-sm font-semibold text-neutral-100">{title}</h3>
        {subtitle ? <p className="mt-0.5 text-xs text-neutral-400">{subtitle}</p> : null}
      </div>
      {right ? <div className="shrink-0">{right}</div> : null}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-neutral-800/70 ${className}`} />;
}

// Inline marker for clearly-stale data: shown when the hub connection is down.
// The data stays visible underneath; this only annotates that it may be old.
export function StaleNotice({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-300 ring-1 ring-inset ring-amber-500/30 ${className}`}
      title={"Hub connection is down \u2014 showing last known data"}
    >
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-amber-400" />
      Stale
    </span>
  );
}

// Centered empty/idle message used inside chart bodies.
export function EmptyState({ message, className = "" }: { message: string; className?: string }) {
  return (
    <div
      className={`flex items-center justify-center rounded-lg border border-dashed border-neutral-800 text-sm text-neutral-500 ${className}`}
    >
      {message}
    </div>
  );
}
