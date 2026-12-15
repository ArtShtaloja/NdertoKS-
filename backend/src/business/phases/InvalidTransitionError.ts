import { ConflictError } from "../shared/ConflictError.js";
import type { PhaseStatus } from "./PhaseStatus.js";

/** HTTP 409: the action is not allowed in the phase's current state (DDD §1.2 T). */
export class InvalidTransitionError extends ConflictError {
  public constructor(status: PhaseStatus, action: string) {
    super(`Cannot ${action} a phase that is ${status}.`);
  }
}
