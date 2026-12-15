import type { PhaseRecord } from "../../data/phases/PhaseRecord.js";
import { ApprovedState } from "./ApprovedState.js";
import { AwaitingApprovalState } from "./AwaitingApprovalState.js";
import { CorrectionRequestedState } from "./CorrectionRequestedState.js";
import { InProgressState } from "./InProgressState.js";
import { NotStartedState } from "./NotStartedState.js";
import type { PhaseState } from "./PhaseState.js";
import { PhaseStatus } from "./PhaseStatus.js";

/**
 * A construction phase, e.g. Foundations. It is the context of the State pattern (DDD §4.6): every
 * transition is handed to the current state object, which returns the next state or refuses.
 */
export class Phase {
  public readonly id: number;
  public readonly projectId: number;
  public readonly name: string;
  public readonly order: number;
  public readonly plannedStart: string;
  public readonly plannedEnd: string;
  private state: PhaseState;

  public constructor(data: Omit<PhaseRecord, "status">, status: string) {
    this.id = data.id;
    this.projectId = data.projectId;
    this.name = data.name;
    this.order = data.order;
    this.plannedStart = data.plannedStart;
    this.plannedEnd = data.plannedEnd;
    this.state = Phase.stateFor(status);
  }

  public getStatus(): PhaseStatus {
    return this.state.getStatus();
  }

  public start(): void {
    this.state = this.state.start();
  }

  public submit(): void {
    this.state = this.state.submit();
  }

  public approve(): void {
    this.state = this.state.approve();
  }

  public requestCorrection(): void {
    this.state = this.state.requestCorrection();
  }

  public canAddReport(): boolean {
    return this.state.canAddReport();
  }

  /** What res.json() sends: the status as text instead of the private state object (DDD §1.2 I). */
  public toJSON(): PhaseRecord {
    return {
      id: this.id,
      projectId: this.projectId,
      name: this.name,
      order: this.order,
      status: this.getStatus(),
      plannedStart: this.plannedStart,
      plannedEnd: this.plannedEnd,
    };
  }

  /** Turns the text stored in the database into the matching state object. */
  private static stateFor(status: string): PhaseState {
    switch (status) {
      case PhaseStatus.NOT_STARTED:
        return new NotStartedState();
      case PhaseStatus.IN_PROGRESS:
        return new InProgressState();
      case PhaseStatus.AWAITING_APPROVAL:
        return new AwaitingApprovalState();
      case PhaseStatus.CORRECTION_REQUESTED:
        return new CorrectionRequestedState();
      case PhaseStatus.APPROVED:
        return new ApprovedState();
      default:
        throw new Error(`Unknown phase status: ${status}`);
    }
  }
}
