import type { Source } from "./sources";

export type Fetcher = (source: Source) => Promise<unknown>;
export type Emit = (event: string, data: unknown) => void;

type HubStatus = "up" | "down";

export class Poller {
  private timers: ReturnType<typeof setInterval>[] = [];
  private last: Partial<Record<string, unknown>> = {};
  private lastJson: Partial<Record<string, string>> = {};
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

  lastValues(): Partial<Record<string, unknown>> {
    return { ...this.last };
  }

  hubState(): HubStatus | null {
    return this.hubStatus;
  }

  private async poll(src: Source): Promise<void> {
    try {
      const data = await this.fetcher(src);
      this.setHubStatus("up");
      const json = JSON.stringify(data);
      if (this.lastJson[src.event] !== json) {
        this.lastJson[src.event] = json;
        this.last[src.event] = data;
        this.emit(src.event, data);
      }
    } catch {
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
