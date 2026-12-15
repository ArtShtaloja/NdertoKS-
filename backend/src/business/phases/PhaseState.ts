import { InvalidTransitionError } from "./InvalidTransitionError.js";
import type { PhaseStatus } from "./PhaseStatus.js";

/**
 * State pattern (DDD §4.6). Every transition is refused here; each concrete state overrides only the
 * transitions it allows and returns the next state.
 */
export abstract class PhaseState {
  public abstract getStatus(): PhaseStatus;

  public start(): PhaseState {
    throw new InvalidTransitionError(this.getStatus(), "start");
  }

  public submit(): PhaseState {
    throw new InvalidTransitionError(this.getStatus(), "submit");
  }

  public approve(): PhaseState {
    throw new InvalidTransitionError(this.getStatus(), "approve");
  }

  public requestCorrection(): PhaseState {
    throw new InvalidTransitionError(this.getStatus(), "request a correction for");
  }

  public canAddReport(): boolean {
    return false;
  }
}
