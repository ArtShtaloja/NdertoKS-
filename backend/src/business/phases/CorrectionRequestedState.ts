import { AwaitingApprovalState } from "./AwaitingApprovalState.js";
import { PhaseState } from "./PhaseState.js";
import { PhaseStatus } from "./PhaseStatus.js";

export class CorrectionRequestedState extends PhaseState {
  public getStatus(): PhaseStatus {
    return PhaseStatus.CORRECTION_REQUESTED;
  }

  public submit(): PhaseState {
    return new AwaitingApprovalState();
  }

  public canAddReport(): boolean {
    return true;
  }
}
