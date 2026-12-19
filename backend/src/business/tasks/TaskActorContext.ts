import { AsyncLocalStorage } from "node:async_hooks"; // Importon varësinë që përdor ky skedar.

/** Request-scoped identity keeps the frozen TasksFacade contract unchanged. */
export class TaskActorContext { // Deklaron tipin ose klasën kryesore të këtij skedari.
  private static readonly storage = new AsyncLocalStorage<number>(); // Përcakton vetinë që ruan këtë të dhënë ose varësi.

  public static run<T>(actorId: number, action: () => T): T { // Kryen pjesën përkatëse të logjikës së modulit.
    return this.storage.run(actorId, action); // Kthen rezultatin e operacionit.
  } // Mbyll bllokun e hapur më sipër.

  public static current(): number { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    const actorId = this.storage.getStore(); // Përgatit vlerën që përdoret në logjikën pasuese.
    if (!actorId) throw new Error("A signed-in user is required for this task operation."); // Kontrollon kushtin para se të vazhdojë.
    return actorId; // Kthen rezultatin e operacionit.
  } // Mbyll bllokun e hapur më sipër.

  /** Returns null when the call does not come from a signed-in task request, e.g. from PhaseService. */
  public static currentOrNull(): number | null {
    return this.storage.getStore() ?? null;
  }
} // Mbyll bllokun e hapur më sipër.
