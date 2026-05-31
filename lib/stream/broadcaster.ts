import type { SourceName } from "./sources";

export type EventName = SourceName | "hub-status";
export type ClientSink = (event: EventName, data: unknown) => void;

export interface BroadcasterOptions {
  maxClients?: number;
}

const DEFAULT_MAX_CLIENTS = 50;

export class Broadcaster {
  private readonly clients = new Set<ClientSink>();
  private readonly last = new Map<EventName, unknown>();
  private readonly maxClients: number;

  constructor(options: BroadcasterOptions = {}) {
    this.maxClients = options.maxClients ?? DEFAULT_MAX_CLIENTS;
  }

  addClient(sink: ClientSink): (() => void) | null {
    if (this.clients.size >= this.maxClients) return null;

    this.clients.add(sink);

    try {
      for (const [event, value] of this.last) {
        sink(event, value);
      }
    } catch {
      this.clients.delete(sink);
      return null;
    }

    let unsubscribed = false;
    return () => {
      if (unsubscribed) return;
      unsubscribed = true;
      this.clients.delete(sink);
    };
  }

  broadcast(event: EventName, data: unknown): void {
    this.last.set(event, data);
    for (const sink of [...this.clients]) {
      try {
        sink(event, data);
      } catch {
        this.clients.delete(sink);
      }
    }
  }

  clientCount(): number {
    return this.clients.size;
  }

  isFull(): boolean {
    return this.clients.size >= this.maxClients;
  }

  lastValues(): Partial<Record<EventName, unknown>> {
    return Object.fromEntries(this.last) as Partial<Record<EventName, unknown>>;
  }
}
