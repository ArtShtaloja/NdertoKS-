import type { IProjectsFacade, ProjectRole } from "../projects/IProjectsFacade.js";
import type { EventBus } from "../shared/EventBus.js";
import { ConflictError } from "../shared/ConflictError.js";
import { ForbiddenError } from "../shared/ForbiddenError.js";
import { NotFoundError } from "../shared/NotFoundError.js";
import { ValidationError } from "../shared/ValidationError.js";
import type { TaskRepository } from "../../data/tasks/TaskRepository.js";
import type { TaskRecord } from "../../data/tasks/TaskRecord.js";
import type { ITasksFacade, PhaseTask, PhaseTaskSummary, Task as TaskContract, TaskStatus } from "./ITasksFacade.js";
import { Task } from "./Task.js";
import { TaskActorContext } from "./TaskActorContext.js";
import type { TaskFactory } from "./TaskFactory.js";

const ANY_ROLE: readonly ProjectRole[] = ["OWNER", "COMPANY", "ARCHITECT", "WORKER"];
const CORRECTION_DEADLINE_DAYS = 7;

/** Checks photo ownership through the shared upload service adapter supplied at startup. */
export interface TaskPhotoVerifier {
  assertPhotosBelongToProject(projectId: number, photoIds: readonly number[]): Promise<void>;
}

export class TaskService implements ITasksFacade {
  public constructor(
    private readonly tasks: TaskRepository,
    private readonly projects: IProjectsFacade,
    private readonly factory: TaskFactory,
    private readonly bus: EventBus,
    private readonly photos: TaskPhotoVerifier,
  ) {}

  public async createTask(phaseId: number, title: string, description: string, deadline: string, assigneeId?: number): Promise<TaskContract> {
    const actorId = TaskActorContext.current();
    const phase = await this.requirePhase(phaseId);
    this.projects.assertProjectRole(phase.projectId, actorId, ["COMPANY"]);
    if (phase.status === "APPROVED" || await this.tasks.isPhaseApproved(phaseId)) throw new ConflictError("The phase is closed for new tasks.");
    const cleanTitle = title.trim();
    if (!cleanTitle) throw new ValidationError("The task title must not be empty.");
    if (!isDate(deadline)) throw new ValidationError("The task deadline must be a valid ISO date.");
    if (assigneeId !== undefined) this.projects.assertProjectRole(phase.projectId, assigneeId, ["WORKER"]);
    const record = await this.tasks.insert(this.factory.createNormalTask(phaseId, cleanTitle, description.trim(), deadline, assigneeId ?? null));
    if (record.assigneeId !== null) await this.bus.publish({ type: "TaskAssigned", taskId: record.id, workerId: record.assigneeId });
    return new Task(record);
  }

  public async assignTask(taskId: number, workerId: number): Promise<void> {
    const record = await this.requireTask(taskId);
    const phase = await this.requirePhase(record.phaseId);
    this.projects.assertProjectRole(phase.projectId, TaskActorContext.current(), ["COMPANY"]);
    this.projects.assertProjectRole(phase.projectId, workerId, ["WORKER"]);
    if (phase.status === "APPROVED" || await this.tasks.isPhaseApproved(record.phaseId)) throw new ConflictError("The phase is closed for new task assignments.");
    record.assigneeId = workerId;
    await this.tasks.update(record);
    await this.bus.publish({ type: "TaskAssigned", taskId, workerId });
  }

  public async updateStatus(taskId: number, status: TaskStatus, photoIds: number[] = []): Promise<void> {
    const record = await this.requireTask(taskId);
    const phase = await this.requirePhase(record.phaseId);
    const actorId = TaskActorContext.current();
    const isCompany = this.hasRole(phase.projectId, actorId, "COMPANY");
    if (!isCompany && record.assigneeId !== actorId) throw new ForbiddenError();
    if (!isCompany) this.projects.assertProjectRole(phase.projectId, actorId, ["WORKER"]);
    const valid = (record.status === "TODO" && status === "IN_PROGRESS" && !isCompany)
      || (record.status === "IN_PROGRESS" && status === "DONE")
      || (record.status === "DONE" && status === "IN_PROGRESS" && isCompany);
    if (!valid) throw new ConflictError("That task status change is not allowed.");
    const uniquePhotoIds = [...new Set(photoIds)];
    if (status === "DONE" && uniquePhotoIds.length === 0) throw new ValidationError("Add at least one photo before completing the task.");
    if (uniquePhotoIds.length) await this.photos.assertPhotosBelongToProject(phase.projectId, uniquePhotoIds);
    record.status = status;
    record.photoIds = uniquePhotoIds;
    await this.tasks.update(record);
    if (status === "DONE") await this.bus.publish({ type: "TaskCompleted", taskId, phaseId: record.phaseId });
  }

  public async getMyTasks(workerId: number): Promise<TaskContract[]> {
    const actorId = TaskActorContext.current();
    if (workerId !== actorId) throw new ForbiddenError();
    const records = await this.tasks.findByAssignee(workerId);
    for (const record of records) {
      const phase = await this.requirePhase(record.phaseId);
      this.projects.assertProjectRole(phase.projectId, actorId, ["WORKER"]);
    }
    return records.map((record) => new Task(record));
  }

  public async getPhaseTaskSummary(phaseId: number): Promise<PhaseTaskSummary> {
    await this.requirePhase(phaseId);
    const records = await this.tasks.findByPhase(phaseId);
    return this.summarize(records);
  }

  public async getPhaseTasks(phaseId: number): Promise<PhaseTask[]> {
    const phase = await this.requirePhase(phaseId);
    this.projects.assertProjectRole(phase.projectId, TaskActorContext.current(), ANY_ROLE);
    const now = new Date();
    return (await this.tasks.findByPhase(phaseId)).map((record) => {
      const task = new Task(record);
      return Object.assign(task, { overdue: task.isOverdue(now) });
    });
  }

  public async createCorrectionTask(event: { phaseId: number; projectId: number; comment: string }): Promise<void> {
    const phase = await this.requirePhase(event.phaseId);
    if (phase.projectId !== event.projectId) throw new ConflictError("The correction event does not match the phase project.");
    const deadline = new Date();
    deadline.setUTCDate(deadline.getUTCDate() + CORRECTION_DEADLINE_DAYS);
    await this.tasks.insert(this.factory.createCorrectionTask({ type: "CorrectionRequested", ...event }, deadline.toISOString().slice(0, 10)));
  }

  public async closePhase(phaseId: number): Promise<void> {
    await this.tasks.markPhaseApproved(phaseId);
  }

  private async requirePhase(phaseId: number) {
    const phase = await this.tasks.findPhase(phaseId);
    if (!phase) throw new NotFoundError("The phase does not exist.");
    return phase;
  }

  private async requireTask(taskId: number): Promise<TaskRecord> {
    const task = await this.tasks.findById(taskId);
    if (!task) throw new NotFoundError("The task does not exist.");
    return task;
  }

  private summarize(records: TaskRecord[]): PhaseTaskSummary {
    const now = new Date();
    return {
      total: records.length,
      done: records.filter((item) => item.status === "DONE").length,
      open: records.filter((item) => item.status !== "DONE").length,
      overdue: records.filter((item) => new Task(item).isOverdue(now)).length,
    };
  }

  private hasRole(projectId: number, userId: number, role: ProjectRole): boolean {
    try { this.projects.assertProjectRole(projectId, userId, [role]); return true; }
    catch (error) { if (error instanceof ForbiddenError) return false; throw error; }
  }
}

function isDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
}
