import type { PhaseReviewRecord } from "../../data/phases/PhaseReviewRecord.js";
import { ReviewDecision } from "./ReviewDecision.js";

/** One decision of the owner on a phase. It is never changed after it is saved. */
export class PhaseReview {
  public readonly id: number;
  public readonly phaseId: number;
  public readonly decision: ReviewDecision;
  public readonly comment: string;
  public readonly decidedBy: number;
  public readonly decidedAt: string;

  public constructor(record: PhaseReviewRecord) {
    this.id = record.id;
    this.phaseId = record.phaseId;
    this.decision = PhaseReview.toDecision(record.decision);
    this.comment = record.comment;
    this.decidedBy = record.decidedBy;
    this.decidedAt = record.decidedAt;
  }

  private static toDecision(value: string): ReviewDecision {
    switch (value) {
      case ReviewDecision.APPROVED:
        return ReviewDecision.APPROVED;
      case ReviewDecision.CORRECTION_REQUESTED:
        return ReviewDecision.CORRECTION_REQUESTED;
      default:
        throw new Error(`Unknown review decision: ${value}`);
    }
  }
}
