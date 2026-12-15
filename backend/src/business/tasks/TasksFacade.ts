import type { ITasksFacade, PhaseTask, PhaseTaskSummary, Task, TaskStatus } from "./ITasksFacade.js"; // Importon varësinë që përdor ky skedar.
import type { TaskService } from "./TaskService.js"; // Importon varësinë që përdor ky skedar.

/** Facade (DDD Â§4.7): keeps TaskService private from phases and the presentation layer. */
export class TasksFacade implements ITasksFacade { // Deklaron tipin ose klasën kryesore të këtij skedari.
  public constructor(private readonly service: TaskService) {} // Deklaron metodën ose konstruktorin për këtë përgjegjësi.

  public createTask(phaseId: number, title: string, description: string, deadline: string, assigneeId?: number): Promise<Task> { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    return this.service.createTask(phaseId, title, description, deadline, assigneeId); // Kthen rezultatin e operacionit.
  } // Mbyll bllokun e hapur më sipër.
  public assignTask(taskId: number, workerId: number): Promise<void> { return this.service.assignTask(taskId, workerId); } // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
  public updateStatus(taskId: number, status: TaskStatus, photoIds?: number[]): Promise<void> { return this.service.updateStatus(taskId, status, photoIds); } // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
  public getMyTasks(workerId: number): Promise<Task[]> { return this.service.getMyTasks(workerId); } // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
  public getPhaseTaskSummary(phaseId: number): Promise<PhaseTaskSummary> { return this.service.getPhaseTaskSummary(phaseId); } // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
  public getPhaseTasks(phaseId: number): Promise<PhaseTask[]> { return this.service.getPhaseTasks(phaseId); } // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
} // Mbyll bllokun e hapur më sipër.
