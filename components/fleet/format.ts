// Pure display formatters for fleet data. No app state, no side effects, so
// these stay trivially unit-testable and reusable across every fleet view.

const DASH = "\u2014"; // em dash, used uniformly for "no data".

export const NO_DATA = DASH;

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB", "PB"];
  const exp = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const unit = units[exp] ?? "B";
  const value = bytes / 1024 ** exp;
  return `${value >= 100 ? value.toFixed(0) : value.toFixed(1)} ${unit}`;
}

export function formatBytesPerSec(bytes: number): string {
  return `${formatBytes(bytes)}/s`;
}

export function formatCompact(n: number): string {
  if (!Number.isFinite(n)) return NO_DATA;
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

export function formatRate(rowsPerS: number): string {
  if (!Number.isFinite(rowsPerS)) return NO_DATA;
  if (rowsPerS === 0) return "0";
  if (rowsPerS < 10) return rowsPerS.toFixed(1);
  return formatCompact(rowsPerS);
}

export function formatMs(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms)) return NO_DATA;
  return `${ms.toFixed(ms < 10 ? 1 : 0)} ms`;
}

export function formatPct(pct: number | null, digits = 0): string {
  if (pct === null || !Number.isFinite(pct)) return NO_DATA;
  return `${pct.toFixed(digits)}%`;
}

export function formatTemp(temp: number | null): string {
  if (temp === null || !Number.isFinite(temp)) return NO_DATA;
  return `${temp.toFixed(0)}\u00b0C`;
}

// Ingest cost in USD. Tiny per-node costs (fractions of a cent/day) need more
// precision than dollars, so sub-$1 values keep four decimals like the hub's view.
export function formatUsd(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return NO_DATA;
  if (v === 0) return "$0";
  return `$${v >= 1 ? v.toFixed(2) : v.toFixed(4)}`;
}

// age_s is "seconds since this node was last seen". Render coarse and human.
export function formatAge(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return NO_DATA;
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const minutes = seconds / 60;
  if (minutes < 60) return `${Math.round(minutes)}m`;
  const hours = minutes / 60;
  if (hours < 24) {
    const h = Math.floor(hours);
    const m = Math.round(minutes - h * 60);
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }
  const days = hours / 24;
  const d = Math.floor(days);
  const h = Math.round(hours - d * 24);
  return h > 0 ? `${d}d ${h}h` : `${d}d`;
}
