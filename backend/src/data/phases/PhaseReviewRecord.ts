/** One row of `phase_reviews`. The decision is plain text here; business/phases turns it into a ReviewDecision. */
export interface PhaseReviewRecord {
  id: number;
  phaseId: number;
  decision: string;
  comment: string;
  decidedBy: number;
  decidedAt: string;
}
