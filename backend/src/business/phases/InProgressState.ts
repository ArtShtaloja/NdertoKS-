import { AwaitingApprovalState } from "./AwaitingApprovalState.js";
import { PhaseState } from "./PhaseState.js";
import { PhaseStatus } from "./PhaseStatus.js";

export class InProgressState extends PhaseState {
  public getStatus(): PhaseStatus {
    return PhaseStatus.IN_PROGRESS;
  }

  public submit(): PhaseState {
    return new AwaitingApprovalState();
  }

  public canAddReport(): boolean {
    return true;
  }
}
