// The JSON that /api/phases sends (DDD §1.2 I). Dates are ISO strings; money is in euro cents.

export type PhaseStatus = "NOT_STARTED" | "IN_PROGRESS" | "AWAITING_APPROVAL" | "CORRECTION_REQUESTED" | "APPROVED";

export interface Phase {
  id: number;
  projectId: number;
  name: string;
  order: number;
  status: PhaseStatus;
  plannedStart: string;
  plannedEnd: string;
}

export interface ProgressReport {
  id: number;
  phaseId: number;
  authorId: number;
  description: string;
  photoIds: number[];
  createdAt: string;
}

export interface PhaseReview {
  id: number;
  phaseId: number;
  decision: "APPROVED" | "CORRECTION_REQUESTED";
  comment: string;
  decidedBy: number;
  decidedAt: string;
}

export interface TaskSummary {
  total: number;
  done: number;
  open: number;
  overdue: number;
}

export interface CostSummary {
  planned: number;
  spent: number;
  remaining: number;
  status: "WITHIN_BUDGET" | "NEAR_LIMIT" | "OVER_BUDGET";
}

export interface PhaseDetail {
  phase: Phase;
  reports: ProgressReport[];
  reviews: PhaseReview[];
  tasks: TaskSummary;
  /** null for the architect and the worker. */
  costs: CostSummary | null;
}

export interface ProjectOverview {
  projectId: number;
  phases: Array<{ phase: Phase; tasks: TaskSummary; costs: CostSummary | null }>;
}

/** The part of D's project data that the phase pages show (GET /api/projects). */
export interface ProjectOption {
  id: number;
  name: string;
}
