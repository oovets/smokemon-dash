import type { Source, SourceName } from "./sources";

export type Fetcher = (source: Source) => Promise<unknown>;
export type Emit = (event: string, data: unknown) => void;

type HubStatus = "up" | "down";

export class Poller {
  private timers: ReturnType<typeof setInterval>[] = [];
  private last: Partial<Record<SourceName | "hub-status", unknown>> = {};
  private lastJson: Partial<Record<SourceName | "hub-status", string>> = {};
  private hubStatus: HubStatus | null = null;
  private running = false;

  constructor(
    private readonly sources: Source[],
    private readonly fetcher: Fetcher,
    private readonly emit: Emit,
  ) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    for (const src of this.sources) {
      void this.poll(src);
      this.timers.push(setInterval(() => void this.poll(src), src.intervalMs));
    }
  }

  stop(): void {
    this.running = false;
    this.timers.forEach(clearInterval);
    this.timers = [];
  }

  // Shallow copy: callers MUST treat returned values as read-only (the broadcaster only serializes them).
  lastValues(): Partial<Record<SourceName | "hub-status", unknown>> {
    return { ...this.last };
  }

  hubState(): HubStatus | null {
    return this.hubStatus;
  }

  // Invariant: change-diff correctness relies on a source's fetch settling before its
  // next interval tick (real fetcher timeout 4s < min interval 5s). Overlapping in-flight
  // polls for the same source are not separately guarded.
  private async poll(src: Source): Promise<void> {
    try {
      const data = await this.fetcher(src);
      if (!this.running) return;
      this.setHubStatus("up");
      const json = JSON.stringify(data);
      if (this.lastJson[src.event] !== json) {
        this.lastJson[src.event] = json;
        this.last[src.event] = data;
        this.emit(src.event, data);
      }
    } catch {
      if (!this.running) return;
      this.setHubStatus("down");
    }
  }

  private setHubStatus(status: HubStatus): void {
    if (this.hubStatus === status) return;
    this.hubStatus = status;
    const payload = { status, ts: Date.now() };
    this.last["hub-status"] = payload;
    this.emit("hub-status", payload);
  }
}
