import type { IProjectsFacade, ProjectRole } from "../projects/IProjectsFacade.js"; // Importon varësinë që përdor ky skedar.
import type { EventBus } from "../shared/EventBus.js"; // Importon varësinë që përdor ky skedar.
import { ConflictError } from "../shared/ConflictError.js"; // Importon varësinë që përdor ky skedar.
import { ForbiddenError } from "../shared/ForbiddenError.js"; // Importon varësinë që përdor ky skedar.
import { NotFoundError } from "../shared/NotFoundError.js"; // Importon varësinë që përdor ky skedar.
import { ValidationError } from "../shared/ValidationError.js"; // Importon varësinë që përdor ky skedar.
import type { TaskRepository } from "../../data/tasks/TaskRepository.js"; // Importon varësinë që përdor ky skedar.
import type { TaskRecord } from "../../data/tasks/TaskRecord.js"; // Importon varësinë që përdor ky skedar.
import type { ITasksFacade, PhaseTask, PhaseTaskSummary, Task as TaskContract, TaskStatus } from "./ITasksFacade.js"; // Importon varësinë që përdor ky skedar.
import { Task } from "./Task.js"; // Importon varësinë që përdor ky skedar.
import { TaskActorContext } from "./TaskActorContext.js"; // Importon varësinë që përdor ky skedar.
import type { TaskFactory } from "./TaskFactory.js"; // Importon varësinë që përdor ky skedar.

const ANY_ROLE: readonly ProjectRole[] = ["OWNER", "COMPANY", "ARCHITECT", "WORKER"]; // Përgatit vlerën që përdoret në logjikën pasuese.
const CORRECTION_DEADLINE_DAYS = 7; // Përgatit vlerën që përdoret në logjikën pasuese.

/** Checks photo ownership through the shared upload service adapter supplied at startup. */
export interface TaskPhotoVerifier { // Deklaron tipin ose klasën kryesore të këtij skedari.
  readonly photoProofRequired: boolean; // Tregon nëse moduli i ruajtjes së fotove kërkon dëshmi.
  assertPhotosBelongToProject(projectId: number, photoIds: readonly number[]): Promise<void>; // Kryen pjesën përkatëse të logjikës së modulit.
} // Mbyll bllokun e hapur më sipër.

export class TaskService implements ITasksFacade { // Deklaron tipin ose klasën kryesore të këtij skedari.
  public constructor( // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    private readonly tasks: TaskRepository, // Përcakton vetinë që ruan këtë të dhënë ose varësi.
    private readonly projects: IProjectsFacade, // Përcakton vetinë që ruan këtë të dhënë ose varësi.
    private readonly factory: TaskFactory, // Përcakton vetinë që ruan këtë të dhënë ose varësi.
    private readonly bus: EventBus, // Përcakton vetinë që ruan këtë të dhënë ose varësi.
    private readonly photos: TaskPhotoVerifier, // Përcakton vetinë që ruan këtë të dhënë ose varësi.
  ) {} // Kryen pjesën përkatëse të logjikës së modulit.

  public async createTask(phaseId: number, title: string, description: string, deadline: string, assigneeId?: number): Promise<TaskContract> { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    const actorId = TaskActorContext.current(); // Përgatit vlerën që përdoret në logjikën pasuese.
    const phase = await this.requirePhase(phaseId); // Përgatit vlerën që përdoret në logjikën pasuese.
    await this.projects.assertProjectRole(phase.projectId, actorId, ["COMPANY"]); // Pret kontrollin e rolit të kompanisë.
    const companyMembers = await this.projects.listProjectMembers(actorId, phase.projectId);
    const company = companyMembers.find((member) => member.userId === actorId && member.role === "COMPANY");
    if (!company) throw new ForbiddenError();
    if (phase.status === "APPROVED" || await this.tasks.isPhaseApproved(phaseId)) throw new ConflictError("The phase is closed for new tasks."); // Kontrollon kushtin para se të vazhdojë.
    const cleanTitle = title.trim(); // Përgatit vlerën që përdoret në logjikën pasuese.
    if (!cleanTitle) throw new ValidationError("The task title must not be empty."); // Kontrollon kushtin para se të vazhdojë.
    if (!isDate(deadline)) throw new ValidationError("The task deadline must be a valid ISO date."); // Kontrollon kushtin para se të vazhdojë.
    if (assigneeId !== undefined) await this.assertWorkerInActorsCompany(phase.projectId, actorId, assigneeId); // Verifikon lidhjen me kompaninë e thirrësit.
    const record = await this.tasks.insert(this.factory.createNormalTask(phaseId, cleanTitle, description.trim(), deadline, assigneeId ?? null, company.id)); // Përgatit vlerën që përdoret në logjikën pasuese.
    if (record.assigneeId !== null) await this.bus.publish({ type: "TaskAssigned", taskId: record.id, workerId: record.assigneeId }); // Kontrollon kushtin para se të vazhdojë.
    return new Task(record); // Kthen rezultatin e operacionit.
  } // Mbyll bllokun e hapur më sipër.

  public async assignTask(taskId: number, workerId: number): Promise<void> { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    const record = await this.requireTask(taskId); // Përgatit vlerën që përdoret në logjikën pasuese.
    const phase = await this.requirePhase(record.phaseId); // Përgatit vlerën që përdoret në logjikën pasuese.
    await this.projects.assertProjectRole(phase.projectId, TaskActorContext.current(), ["COMPANY"]); // Pret kontrollin e rolit të kompanisë.
    const companyMemberId = await this.assertWorkerInActorsCompany(phase.projectId, TaskActorContext.current(), workerId); // Verifikon lidhjen me kompaninë e thirrësit.
    if (record.companyMemberId !== null && record.companyMemberId !== companyMemberId) throw new ForbiddenError();
    if (phase.status === "APPROVED" || await this.tasks.isPhaseApproved(record.phaseId)) throw new ConflictError("The phase is closed for new task assignments."); // Kontrollon kushtin para se të vazhdojë.
    record.assigneeId = workerId; // Kryen pjesën përkatëse të logjikës së modulit.
    record.companyMemberId = companyMemberId;
    await this.tasks.update(record); // Pret përfundimin e veprimit asinkron.
    await this.bus.publish({ type: "TaskAssigned", taskId, workerId }); // Pret përfundimin e veprimit asinkron.
  } // Mbyll bllokun e hapur më sipër.

  public async updateStatus(taskId: number, status: TaskStatus, photoIds: number[] = []): Promise<void> { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    const record = await this.requireTask(taskId); // Përgatit vlerën që përdoret në logjikën pasuese.
    const phase = await this.requirePhase(record.phaseId); // Përgatit vlerën që përdoret në logjikën pasuese.
    const actorId = TaskActorContext.current(); // Përgatit vlerën që përdoret në logjikën pasuese.
    const isCompany = await this.hasRole(phase.projectId, actorId, "COMPANY"); // Përcakton rolin pasi të përfundojë verifikimi.
    if (isCompany) await this.assertTaskBelongsToActorsCompany(phase.projectId, actorId, record.companyMemberId, record.assigneeId);
    if (!isCompany && record.assigneeId !== actorId) throw new ForbiddenError(); // Kontrollon kushtin para se të vazhdojë.
    if (!isCompany) {
      await this.projects.assertProjectRole(phase.projectId, actorId, ["WORKER"]);
      if (!(await this.workerBelongsToTaskCompany(phase.projectId, actorId, record.companyMemberId))) throw new ForbiddenError();
    }
    const valid = (record.status === "TODO" && status === "IN_PROGRESS" && !isCompany) // Përgatit vlerën që përdoret në logjikën pasuese.
      || (record.status === "IN_PROGRESS" && status === "DONE") // Kryen pjesën përkatëse të logjikës së modulit.
      || (record.status === "DONE" && status === "IN_PROGRESS" && isCompany); // Kryen pjesën përkatëse të logjikës së modulit.
    if (!valid) throw new ConflictError("That task status change is not allowed."); // Kontrollon kushtin para se të vazhdojë.
    const uniquePhotoIds = [...new Set(photoIds)]; // Përgatit vlerën që përdoret në logjikën pasuese.
    if (status === "DONE" && uniquePhotoIds.length === 0 && this.photos.photoProofRequired) throw new ValidationError("Add at least one photo before completing the task."); // Kërkon foto vetëm kur shërbimi i tyre është aktiv.
    if (uniquePhotoIds.length) await this.photos.assertPhotosBelongToProject(phase.projectId, uniquePhotoIds); // Kontrollon kushtin para se të vazhdojë.
    record.status = status; // Kryen pjesën përkatëse të logjikës së modulit.
    if (status === "DONE") record.photoIds = uniquePhotoIds; // Reopening a task keeps its evidence photos.
    await this.tasks.update(record); // Pret përfundimin e veprimit asinkron.
    if (status === "DONE") await this.bus.publish({ type: "TaskCompleted", taskId, phaseId: record.phaseId }); // Kontrollon kushtin para se të vazhdojë.
  } // Mbyll bllokun e hapur më sipër.

  public async getMyTasks(workerId: number): Promise<TaskContract[]> { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    const actorId = TaskActorContext.current(); // Përgatit vlerën që përdoret në logjikën pasuese.
    if (workerId !== actorId) throw new ForbiddenError(); // Kontrollon kushtin para se të vazhdojë.
    const records = await this.tasks.findByAssignee(workerId); // Përgatit vlerën që përdoret në logjikën pasuese.
    const accessible: TaskRecord[] = [];
    for (const record of records) { // Kryen pjesën përkatëse të logjikës së modulit.
      const phase = await this.requirePhase(record.phaseId); // Përgatit vlerën që përdoret në logjikën pasuese.
      if (await this.hasRole(phase.projectId, actorId, "WORKER") && await this.workerBelongsToTaskCompany(phase.projectId, actorId, record.companyMemberId)) accessible.push(record);
    } // Mbyll bllokun e hapur më sipër.
    return accessible.map((record) => new Task(record)); // Kthen rezultatin e operacionit.
  } // Mbyll bllokun e hapur më sipër.

  public async getPhaseTaskSummary(phaseId: number): Promise<PhaseTaskSummary> { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    const phase = await this.requirePhase(phaseId); // Pret përfundimin e veprimit asinkron.
    const actorId = TaskActorContext.currentOrNull(); // Null when another module (PhaseService) asks for the summary.
    if (actorId !== null) await this.projects.assertProjectRole(phase.projectId, actorId, ANY_ROLE); // A signed-in caller must be a project member.
    const records = await this.tasks.findByPhase(phaseId); // Përgatit vlerën që përdoret në logjikën pasuese.
    return this.summarize(records); // Kthen rezultatin e operacionit.
  } // Mbyll bllokun e hapur më sipër.

  public async getPhaseTasks(phaseId: number): Promise<PhaseTask[]> { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    const phase = await this.requirePhase(phaseId); // Përgatit vlerën që përdoret në logjikën pasuese.
    const actorId = TaskActorContext.current(); // Merr përdoruesin e kyçur.
    await this.projects.assertProjectRole(phase.projectId, actorId, ANY_ROLE); // Pret kontrollin e anëtarësisë para listimit.
    const members = await this.projects.listProjectMembers(actorId, phase.projectId); // Merr anëtarët aktivë të projektit.
    const actor = members.find((member) => member.userId === actorId); // Gjen anëtarësinë e thirrësit.
    const records = (await this.tasks.findByPhase(phaseId)).filter((record) => {
      if (actor?.role === "OWNER" || actor?.role === "ARCHITECT") return true;
      if (actor?.role === "WORKER") return record.assigneeId === actorId;
      if (actor?.role === "COMPANY") {
        return record.companyMemberId === actor.id || (record.type === "CORRECTION" && record.companyMemberId === null);
      }
      return false;
    });
    const now = new Date(); // Përgatit vlerën që përdoret në logjikën pasuese.
    return records.map((record) => { // Kthen rezultatin e operacionit.
      const task = new Task(record); // Përgatit vlerën që përdoret në logjikën pasuese.
      return Object.assign(task, { overdue: task.isOverdue(now) }); // Kthen rezultatin e operacionit.
    }); // Mbyll bllokun e hapur më sipër.
  } // Mbyll bllokun e hapur më sipër.

  public async createCorrectionTask(event: { phaseId: number; projectId: number; comment: string }): Promise<void> { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    const phase = await this.requirePhase(event.phaseId); // Përgatit vlerën që përdoret në logjikën pasuese.
    if (phase.projectId !== event.projectId) throw new ConflictError("The correction event does not match the phase project."); // Kontrollon kushtin para se të vazhdojë.
    const deadline = new Date(); // Përgatit vlerën që përdoret në logjikën pasuese.
    deadline.setUTCDate(deadline.getUTCDate() + CORRECTION_DEADLINE_DAYS); // Kryen pjesën përkatëse të logjikës së modulit.
    await this.tasks.insert(this.factory.createCorrectionTask({ type: "CorrectionRequested", ...event }, deadline.toISOString().slice(0, 10))); // Pret përfundimin e veprimit asinkron.
  } // Mbyll bllokun e hapur më sipër.

  public async closePhase(phaseId: number): Promise<void> { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    await this.tasks.markPhaseApproved(phaseId); // Pret përfundimin e veprimit asinkron.
  } // Mbyll bllokun e hapur më sipër.

  public async unassignRemovedWorker(projectId: number, workerId: number): Promise<void> {
    await this.tasks.unassignWorkerTasks(projectId, workerId);
  }

  public async unassignWorkerAfterCompanyChange(projectId: number, workerId: number, newCompanyMemberId: number): Promise<void> {
    await this.tasks.unassignWorkerTasksOutsideCompany(projectId, workerId, newCompanyMemberId);
  }

  private async requirePhase(phaseId: number) { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    const phase = await this.tasks.findPhase(phaseId); // Përgatit vlerën që përdoret në logjikën pasuese.
    if (!phase) throw new NotFoundError("The phase does not exist."); // Kontrollon kushtin para se të vazhdojë.
    return phase; // Kthen rezultatin e operacionit.
  } // Mbyll bllokun e hapur më sipër.

  private async requireTask(taskId: number): Promise<TaskRecord> { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    const task = await this.tasks.findById(taskId); // Përgatit vlerën që përdoret në logjikën pasuese.
    if (!task) throw new NotFoundError("The task does not exist."); // Kontrollon kushtin para se të vazhdojë.
    return task; // Kthen rezultatin e operacionit.
  } // Mbyll bllokun e hapur më sipër.

  private summarize(records: TaskRecord[]): PhaseTaskSummary { // Deklaron metodën ose konstruktorin për këtë përgjegjësi.
    const now = new Date(); // Përgatit vlerën që përdoret në logjikën pasuese.
    return { // Kthen rezultatin e operacionit.
      total: records.length, // Vendos vlerën e fushës përkatëse.
      done: records.filter((item) => item.status === "DONE").length, // Vendos vlerën e fushës përkatëse.
      open: records.filter((item) => item.status !== "DONE").length, // Vendos vlerën e fushës përkatëse.
      overdue: records.filter((item) => new Task(item).isOverdue(now)).length, // Vendos vlerën e fushës përkatëse.
    }; // Mbyll bllokun e hapur më sipër.
  } // Mbyll bllokun e hapur më sipër.

  private async hasRole(projectId: number, userId: number, role: ProjectRole): Promise<boolean> { // Kontrollon rolin pa humbur gabimet asinkrone.
    try { await this.projects.assertProjectRole(projectId, userId, [role]); return true; } // Pret përfundimin e verifikimit të rolit.
    catch (error) { if (error instanceof ForbiddenError) return false; throw error; } // Vetëm refuzimi i qasjes kthehet në false.
  } // Mbyll bllokun e hapur më sipër.

  private async assertWorkerInActorsCompany(projectId: number, actorId: number, workerId: number): Promise<number> {
    await this.projects.assertProjectRole(projectId, workerId, ["WORKER"]);
    const members = await this.projects.listProjectMembers(actorId, projectId);
    const company = members.find((member) => member.userId === actorId && member.role === "COMPANY");
    const worker = members.find((member) => member.userId === workerId && member.role === "WORKER");
    if (!company || !worker || worker.companyMemberId !== company.id) throw new ForbiddenError();
    return company.id;
  }

  private async assertTaskBelongsToActorsCompany(projectId: number, actorId: number, taskCompanyMemberId: number | null, workerId: number | null): Promise<void> {
    if (workerId === null) throw new ForbiddenError();
    const members = await this.projects.listProjectMembers(actorId, projectId);
    const company = members.find((member) => member.userId === actorId && member.role === "COMPANY");
    const worker = members.find((member) => member.userId === workerId && member.role === "WORKER");
    if (!company || !worker || worker.companyMemberId !== company.id || taskCompanyMemberId !== company.id) throw new ForbiddenError();
  }

  private async workerBelongsToTaskCompany(projectId: number, workerId: number, taskCompanyMemberId: number | null): Promise<boolean> {
    if (taskCompanyMemberId === null) return false;
    const members = await this.projects.listProjectMembers(workerId, projectId);
    const worker = members.find((member) => member.userId === workerId && member.role === "WORKER");
    return worker?.companyMemberId === taskCompanyMemberId;
  }
} // Mbyll bllokun e hapur më sipër.

function isDate(value: string): boolean { // Kryen pjesën përkatëse të logjikës së modulit.
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value; // Kthen rezultatin e operacionit.
} // Mbyll bllokun e hapur më sipër.
