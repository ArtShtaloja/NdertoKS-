/** The five states of a phase, stored as text in `phases.status` (DDD §1.2 S). */
export enum PhaseStatus {
  NOT_STARTED = "NOT_STARTED",
  IN_PROGRESS = "IN_PROGRESS",
  AWAITING_APPROVAL = "AWAITING_APPROVAL",
  CORRECTION_REQUESTED = "CORRECTION_REQUESTED",
  APPROVED = "APPROVED",
}
