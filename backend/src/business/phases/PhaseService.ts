import type { PhaseRepository } from "../../data/phases/PhaseRepository.js";
import type { PhaseReviewRepository } from "../../data/phases/PhaseReviewRepository.js";
import type { ProgressReportRepository } from "../../data/phases/ProgressReportRepository.js";
import type { IBudgetFacade } from "../budget/IBudgetFacade.js";
import type { PhaseCostSummary } from "../budget/PhaseCostSummary.js";
import type { IProjectsFacade, ProjectRole } from "../projects/IProjectsFacade.js";
import { ConflictError } from "../shared/ConflictError.js";
import type { EventBus } from "../shared/EventBus.js";
import type { FileStorage } from "../shared/FileStorage.js";
import { ForbiddenError } from "../shared/ForbiddenError.js";
import { NotFoundError } from "../shared/NotFoundError.js";
import { ValidationError } from "../shared/ValidationError.js";
import type { ITasksFacade } from "../tasks/ITasksFacade.js";
import { InvalidTransitionError } from "./InvalidTransitionError.js";
import { Phase } from "./Phase.js";
import type { PhaseDetail } from "./PhaseDetail.js";
import { PhaseReview } from "./PhaseReview.js";
import { PhaseStatus } from "./PhaseStatus.js";
import { ProgressReport } from "./ProgressReport.js";
import type { ProjectOverview } from "./ProjectOverview.js";
import { ReviewDecision } from "./ReviewDecision.js";

const ANY_ROLE: readonly ProjectRole[] = ["OWNER", "COMPANY", "ARCHITECT", "WORKER"];
const CHANGED_MEANWHILE = "The phase was changed by another request. Reload it and try again.";

/**
 * The rules of the phases module (SAD §4.3, op-specs in DDD §2.2). Each operation checks its
 * preconditions in the order of the op-spec, asks the Phase for the transition, saves through the
 * repositories, and publishes its event only after the change is saved.
 */
export class PhaseService {
  public constructor(
    private readonly phases: PhaseRepository,
    private readonly reports: ProgressReportRepository,
    private readonly reviews: PhaseReviewRepository,
    private readonly projects: IProjectsFacade,
    private readonly tasks: ITasksFacade,
    private readonly budget: IBudgetFacade,
    private readonly files: FileStorage,
    private readonly bus: EventBus,
  ) {}

  public async createPhase(
    actorId: number,
    projectId: number,
    name: string,
    order: number,
    plannedStart: string,
    plannedEnd: string,
  ): Promise<Phase> {
    await this.projects.assertProjectRole(projectId, actorId, ["COMPANY"]);
    const cleanName = name.trim();
    if (cleanName === "") throw new ValidationError("The phase name must not be empty.");
    if (!Number.isInteger(order) || order < 1) throw new ValidationError("The order must be a whole number from 1 up.");
    if (plannedStart > plannedEnd) throw new ValidationError("The planned start must not be after the planned end.");

    const record = await this.phases.insert({
      projectId,
      name: cleanName,
      order,
      status: PhaseStatus.NOT_STARTED,
      plannedStart,
      plannedEnd,
    });
    return new Phase(record, record.status);
  }

  public async startPhase(actorId: number, phaseId: number): Promise<Phase> {
    const phase = await this.loadPhase(phaseId);
    await this.projects.assertProjectRole(phase.projectId, actorId, ["COMPANY"]);
    const from = phase.getStatus();
    phase.start();
    await this.saveStatus(phase, from);
    return phase;
  }

  public async addProgressReport(
    actorId: number,
    phaseId: number,
    description: string,
    photoIds: number[],
  ): Promise<ProgressReport> {
    const phase = await this.loadPhase(phaseId);
    await this.projects.assertProjectRole(phase.projectId, actorId, ["COMPANY"]);
    if (!phase.canAddReport()) throw new InvalidTransitionError(phase.getStatus(), "add a report to");
    const text = description.trim();
    if (text === "") throw new ValidationError("The report description must not be empty.");
    for (const photoId of new Set(photoIds)) await this.assertProjectPhoto(photoId, phase.projectId);

    const record = await this.reports.insert({ phaseId, authorId: actorId, description: text, photoIds });
    return new ProgressReport(record);
  }

  public async submitForApproval(actorId: number, phaseId: number): Promise<Phase> {
    const phase = await this.loadPhase(phaseId);
    await this.projects.assertProjectRole(phase.projectId, actorId, ["COMPANY"]);
    const from = phase.getStatus();
    phase.submit();
    const summary = await this.tasks.getPhaseTaskSummary(phaseId);
    if (summary.open > 0) throw new ConflictError(`The phase still has ${summary.open} open task(s).`);

    await this.saveStatus(phase, from);
    await this.bus.publish({ type: "PhaseSubmitted", phaseId, projectId: phase.projectId });
    return phase;
  }

  public async approvePhase(actorId: number, phaseId: number, comment?: string): Promise<PhaseReview> {
    const phase = await this.loadPhase(phaseId);
    await this.projects.assertProjectRole(phase.projectId, actorId, ["OWNER"]);
    const from = phase.getStatus();
    phase.approve();

    const review = await this.saveDecision(phase, from, ReviewDecision.APPROVED, comment?.trim() ?? "", actorId);
    await this.bus.publish({ type: "PhaseApproved", phaseId, projectId: phase.projectId, ownerId: actorId });
    return review;
  }

  public async requestCorrection(actorId: number, phaseId: number, comment: string): Promise<PhaseReview> {
    const phase = await this.loadPhase(phaseId);
    await this.projects.assertProjectRole(phase.projectId, actorId, ["OWNER"]);
    const text = comment.trim();
    if (text === "") throw new ValidationError("Write what must be corrected.");
    const from = phase.getStatus();
    phase.requestCorrection();

    const review = await this.saveDecision(phase, from, ReviewDecision.CORRECTION_REQUESTED, text, actorId);
    await this.bus.publish({ type: "CorrectionRequested", phaseId, projectId: phase.projectId, comment: text });
    return review;
  }

  public async getPhaseDetail(actorId: number, phaseId: number): Promise<PhaseDetail> {
    const phase = await this.loadPhase(phaseId);
    await this.projects.assertProjectRole(phase.projectId, actorId, ANY_ROLE);
    const reports = await this.reports.findByPhase(phaseId);
    const reviews = await this.reviews.findByPhase(phaseId);
    const tasks = await this.tasks.getPhaseTaskSummary(phaseId);
    const showCosts = await this.canSeeCosts(phase.projectId, actorId);

    return {
      phase,
      reports: reports.map((record) => new ProgressReport(record)),
      reviews: reviews.map((record) => new PhaseReview(record)),
      tasks,
      costs: showCosts ? await this.budget.getPhaseCostSummary(phaseId) : null,
    };
  }

  public async getProjectOverview(actorId: number, projectId: number): Promise<ProjectOverview> {
    await this.projects.assertProjectRole(projectId, actorId, ANY_ROLE);
    const records = await this.phases.findByProject(projectId);
    const showCosts = await this.canSeeCosts(projectId, actorId);

    const phases: ProjectOverview["phases"] = [];
    for (const record of records) {
      const phase = new Phase(record, record.status);
      const tasks = await this.tasks.getPhaseTaskSummary(phase.id);
      const costs: PhaseCostSummary | null = showCosts ? await this.budget.getPhaseCostSummary(phase.id) : null;
      phases.push({ phase, tasks, costs });
    }
    return { projectId, phases };
  }

  private async loadPhase(phaseId: number): Promise<Phase> {
    const record = await this.phases.findById(phaseId);
    if (!record) throw new NotFoundError("The phase does not exist.");
    return new Phase(record, record.status);
  }

  /** Only the owner and the company see costs. Any error other than "forbidden" is a real error. */
  private async canSeeCosts(projectId: number, actorId: number): Promise<boolean> {
    try {
      await this.projects.assertProjectRole(projectId, actorId, ["OWNER", "COMPANY"]);
      return true;
    } catch (error) {
      if (error instanceof ForbiddenError) return false;
      throw error;
    }
  }

  /** A report photo must be a PHOTO uploaded to this project (op-spec addProgressReport, pre-condition 4). */
  private async assertProjectPhoto(photoId: number, projectId: number): Promise<void> {
    try {
      await this.files.assertBelongsToProject(photoId, projectId, "PHOTO");
    } catch (error) {
      if (error instanceof NotFoundError) throw new ValidationError("Every photo must be uploaded to this project first.");
      throw error;
    }
  }

  /** Saves the phase's new status, only if the database still holds `from`. */
  private async saveStatus(phase: Phase, from: PhaseStatus): Promise<void> {
    const saved = await this.phases.updateStatus(phase.id, from, phase.getStatus());
    if (!saved) throw new ConflictError(CHANGED_MEANWHILE);
  }

  /** Saves the new status and the owner's decision together, only if the database still holds `from`. */
  private async saveDecision(
    phase: Phase,
    from: PhaseStatus,
    decision: ReviewDecision,
    comment: string,
    actorId: number,
  ): Promise<PhaseReview> {
    const record = await this.phases.saveDecision(phase.id, from, phase.getStatus(), {
      decision,
      comment,
      decidedBy: actorId,
    });
    if (!record) throw new ConflictError(CHANGED_MEANWHILE);
    return new PhaseReview(record);
  }
}
