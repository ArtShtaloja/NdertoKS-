import { InProgressState } from "./InProgressState.js";
import { PhaseState } from "./PhaseState.js";
import { PhaseStatus } from "./PhaseStatus.js";

export class NotStartedState extends PhaseState {
  public getStatus(): PhaseStatus {
    return PhaseStatus.NOT_STARTED;
  }

  public start(): PhaseState {
    return new InProgressState();
  }
}
