import type { PhaseCostSummary } from "../budget/PhaseCostSummary.js";
import type { PhaseTaskSummary } from "../tasks/ITasksFacade.js";
import type { Phase } from "./Phase.js";
import type { PhaseReview } from "./PhaseReview.js";
import type { ProgressReport } from "./ProgressReport.js";

/** Everything the phase page shows, collected from A, B and C (DDD §1.2 I). */
export interface PhaseDetail {
  phase: Phase;
  /** Newest first, each with its photo ids. */
  reports: ProgressReport[];
  /** The owner's decisions, newest first. */
  reviews: PhaseReview[];
  /** From C. */
  tasks: PhaseTaskSummary;
  /** From B; null for the architect and the worker. */
  costs: PhaseCostSummary | null;
}
