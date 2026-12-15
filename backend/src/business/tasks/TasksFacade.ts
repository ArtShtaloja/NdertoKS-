import type { ITasksFacade, PhaseTask, PhaseTaskSummary, Task, TaskStatus } from "./ITasksFacade.js";
import type { TaskService } from "./TaskService.js";

/** Facade (DDD §4.7): keeps TaskService private from phases and the presentation layer. */
export class TasksFacade implements ITasksFacade {
  public constructor(private readonly service: TaskService) {}

  public createTask(phaseId: number, title: string, description: string, deadline: string, assigneeId?: number): Promise<Task> {
    return this.service.createTask(phaseId, title, description, deadline, assigneeId);
  }
  public assignTask(taskId: number, workerId: number): Promise<void> { return this.service.assignTask(taskId, workerId); }
  public updateStatus(taskId: number, status: TaskStatus, photoIds?: number[]): Promise<void> { return this.service.updateStatus(taskId, status, photoIds); }
  public getMyTasks(workerId: number): Promise<Task[]> { return this.service.getMyTasks(workerId); }
  public getPhaseTaskSummary(phaseId: number): Promise<PhaseTaskSummary> { return this.service.getPhaseTaskSummary(phaseId); }
  public getPhaseTasks(phaseId: number): Promise<PhaseTask[]> { return this.service.getPhaseTasks(phaseId); }
}
