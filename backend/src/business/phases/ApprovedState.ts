import { PhaseState } from "./PhaseState.js";
import { PhaseStatus } from "./PhaseStatus.js";

/** The final state: every transition is refused (inherited from PhaseState). */
export class ApprovedState extends PhaseState {
  public getStatus(): PhaseStatus {
    return PhaseStatus.APPROVED;
  }
}
