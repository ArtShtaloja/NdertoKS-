import type { ITasksFacade, PhaseTask, PhaseTaskSummary, Task } from "../../tasks/ITasksFacade.js";

/**
 * TEMPORARY stand-in for C's TasksFacade (DDD §4.2): every phase has no tasks, so a phase can always
 * be submitted. Delete it when business/tasks/index.ts exports tasksFacade.
 */
export class TasksFacadeStub implements ITasksFacade {
  public async getPhaseTaskSummary(_phaseId: number): Promise<PhaseTaskSummary> {
    return { total: 0, done: 0, open: 0, overdue: 0 };
  }

  public async getPhaseTasks(_phaseId: number): Promise<PhaseTask[]> {
    return [];
  }

  public createTask(): Promise<Task> {
    return this.notAvailable();
  }

  public assignTask(): Promise<void> {
    return this.notAvailable();
  }

  public updateStatus(): Promise<void> {
    return this.notAvailable();
  }

  public getMyTasks(): Promise<Task[]> {
    return this.notAvailable();
  }

  private notAvailable(): never {
    throw new Error("TasksFacadeStub: the phases module uses only getPhaseTaskSummary.");
  }
}
