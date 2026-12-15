import { ApprovedState } from "./ApprovedState.js";
import { CorrectionRequestedState } from "./CorrectionRequestedState.js";
import { PhaseState } from "./PhaseState.js";
import { PhaseStatus } from "./PhaseStatus.js";

export class AwaitingApprovalState extends PhaseState {
  public getStatus(): PhaseStatus {
    return PhaseStatus.AWAITING_APPROVAL;
  }

  public approve(): PhaseState {
    return new ApprovedState();
  }

  public requestCorrection(): PhaseState {
    return new CorrectionRequestedState();
  }
}
