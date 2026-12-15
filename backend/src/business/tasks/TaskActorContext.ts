import { AsyncLocalStorage } from "node:async_hooks";

/** Request-scoped identity keeps the frozen TasksFacade contract unchanged. */
export class TaskActorContext {
  private static readonly storage = new AsyncLocalStorage<number>();

  public static run<T>(actorId: number, action: () => T): T {
    return this.storage.run(actorId, action);
  }

  public static current(): number {
    const actorId = this.storage.getStore();
    if (!actorId) throw new Error("A signed-in user is required for this task operation.");
    return actorId;
  }
}
