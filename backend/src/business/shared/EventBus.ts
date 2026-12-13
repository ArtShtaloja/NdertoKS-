import type { DomainEvent, EventOf, EventType } from "./DomainEvent.js";

type Handler = (event: DomainEvent) => Promise<void> | void;

/**
 * Observer + Singleton (DDD §4.5). Modules publish events here; handlers that subscribed at startup
 * receive them. There is exactly one instance, so every module publishes and subscribes on the same bus.
 */
export class EventBus {
  private static instance: EventBus | undefined;
  private readonly handlers = new Map<EventType, Handler[]>();

  private constructor() {}

  public static getInstance(): EventBus {
    if (!EventBus.instance) EventBus.instance = new EventBus();
    return EventBus.instance;
  }

  /** Registers a handler for one event type. Call it only at startup, from registerEventHandlers(bus). */
  public subscribe<T extends EventType>(eventType: T, handler: (event: EventOf<T>) => Promise<void> | void): void {
    const list = this.handlers.get(eventType) ?? [];
    list.push(handler as Handler);
    this.handlers.set(eventType, list);
  }

  /**
   * Gives the event to every handler of its type, one after another, and waits for each.
   * Never throws: a failing handler is logged and the others still run, because the publisher has
   * already saved its change.
   */
  public async publish(event: DomainEvent): Promise<void> {
    for (const handler of this.handlers.get(event.type) ?? []) {
      try {
        await handler(event);
      } catch (error) {
        console.error(`EventBus: handler for ${event.type} failed`, error);
      }
    }
  }
}
