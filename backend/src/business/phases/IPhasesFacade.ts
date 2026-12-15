import type { Phase } from "./Phase.js";
import type { PhaseDetail } from "./PhaseDetail.js";
import type { PhaseReview } from "./PhaseReview.js";
import type { ProgressReport } from "./ProgressReport.js";
import type { ProjectOverview } from "./ProjectOverview.js";

/**
 * The contract of the phases module (SAD §4.3 I, DDD §1.2). `actorId` is the logged-in user; the
 * controller takes it from the JWT. Dates are ISO strings ("2026-12-11").
 */
export interface IPhasesFacade {
  createPhase(
    actorId: number,
    projectId: number,
    name: string,
    order: number,
    plannedStart: string,
    plannedEnd: string,
  ): Promise<Phase>;

  startPhase(actorId: number, phaseId: number): Promise<Phase>;

  addProgressReport(actorId: number, phaseId: number, description: string, photoIds: number[]): Promise<ProgressReport>;

  submitForApproval(actorId: number, phaseId: number): Promise<Phase>;

  approvePhase(actorId: number, phaseId: number, comment?: string): Promise<PhaseReview>;

  requestCorrection(actorId: number, phaseId: number, comment: string): Promise<PhaseReview>;

  getPhaseDetail(actorId: number, phaseId: number): Promise<PhaseDetail>;

  getProjectOverview(actorId: number, projectId: number): Promise<ProjectOverview>;
}
