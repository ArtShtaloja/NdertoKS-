import type { IPhasesFacade } from "./IPhasesFacade.js";
import type { Phase } from "./Phase.js";
import type { PhaseDetail } from "./PhaseDetail.js";
import type { PhaseReview } from "./PhaseReview.js";
import type { PhaseService } from "./PhaseService.js";
import type { ProgressReport } from "./ProgressReport.js";
import type { ProjectOverview } from "./ProjectOverview.js";

/** Facade (DDD §4.2): the only door into the phases module. Every call goes straight to PhaseService. */
export class PhasesFacade implements IPhasesFacade {
  public constructor(private readonly service: PhaseService) {}

  public createPhase(
    actorId: number,
    projectId: number,
    name: string,
    order: number,
    plannedStart: string,
    plannedEnd: string,
  ): Promise<Phase> {
    return this.service.createPhase(actorId, projectId, name, order, plannedStart, plannedEnd);
  }

  public startPhase(actorId: number, phaseId: number): Promise<Phase> {
    return this.service.startPhase(actorId, phaseId);
  }

  public addProgressReport(
    actorId: number,
    phaseId: number,
    description: string,
    photoIds: number[],
  ): Promise<ProgressReport> {
    return this.service.addProgressReport(actorId, phaseId, description, photoIds);
  }

  public submitForApproval(actorId: number, phaseId: number): Promise<Phase> {
    return this.service.submitForApproval(actorId, phaseId);
  }

  public approvePhase(actorId: number, phaseId: number, comment?: string): Promise<PhaseReview> {
    return this.service.approvePhase(actorId, phaseId, comment);
  }

  public requestCorrection(actorId: number, phaseId: number, comment: string): Promise<PhaseReview> {
    return this.service.requestCorrection(actorId, phaseId, comment);
  }

  public getPhaseDetail(actorId: number, phaseId: number): Promise<PhaseDetail> {
    return this.service.getPhaseDetail(actorId, phaseId);
  }

  public getProjectOverview(actorId: number, projectId: number): Promise<ProjectOverview> {
    return this.service.getProjectOverview(actorId, projectId);
  }
}
