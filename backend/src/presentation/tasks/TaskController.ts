import type { Request, Response } from "express";
import { z } from "zod";
import type { ITasksFacade, TaskStatus } from "../../business/tasks/ITasksFacade.js";
import { TaskActorContext } from "../../business/tasks/TaskActorContext.js";
import type { AuthService } from "../../business/shared/AuthService.js";
import { ValidationError } from "../../business/shared/ValidationError.js";

const MAX_INT = 2147483647;
const id = z.coerce.number().int().positive().max(MAX_INT);
const createSchema = z.object({
  phaseId: id,
  title: z.string().max(255),
  description: z.string().max(10000).default(""),
  deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  assigneeId: id.optional(),
});
const assignSchema = z.object({ workerId: id });
const statusSchema = z.object({
  status: z.enum(["TODO", "IN_PROGRESS", "DONE"]),
  photoIds: z.array(id).max(20).optional(),
});

export class TaskController {
  public constructor(private readonly facade: ITasksFacade, private readonly auth: AuthService) {}

  public create = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const body = this.parse(createSchema, request.body);
    const task = await TaskActorContext.run(actorId, () => this.facade.createTask(
      body.phaseId, body.title, body.description, body.deadline, body.assigneeId,
    ));
    response.status(201).json(task);
  };

  public assign = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const taskId = this.parse(id, request.params.taskId);
    const body = this.parse(assignSchema, request.body);
    await TaskActorContext.run(actorId, () => this.facade.assignTask(taskId, body.workerId));
    response.status(204).end();
  };

  public updateStatus = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const taskId = this.parse(id, request.params.taskId);
    const body = this.parse(statusSchema, request.body);
    await TaskActorContext.run(actorId, () => this.facade.updateStatus(taskId, body.status as TaskStatus, body.photoIds));
    response.status(204).end();
  };

  public getMyTasks = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    response.json(await TaskActorContext.run(actorId, () => this.facade.getMyTasks(actorId)));
  };

  public getPhaseTasks = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const phaseId = this.parse(id, request.query.phaseId);
    response.json(await TaskActorContext.run(actorId, () => this.facade.getPhaseTasks(phaseId)));
  };

  public getPhaseSummary = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const phaseId = this.parse(id, request.query.phaseId);
    response.json(await TaskActorContext.run(actorId, () => this.facade.getPhaseTaskSummary(phaseId)));
  };

  private actorId(request: Request, response: Response): number | null {
    const header = request.headers.authorization;
    if (header?.startsWith("Bearer ")) {
      try {
        return this.auth.getCurrentUserId(header.slice("Bearer ".length));
      } catch {
        // Kërkesa vazhdon te përgjigjja 401 kur tokeni nuk është i vlefshëm.
      }
    }
    response.status(401).json({ message: "Please log in again." });
    return null;
  }

  private parse<S extends z.ZodTypeAny>(schema: S, value: unknown): z.infer<S> {
    const result = schema.safeParse(value);
    if (!result.success) {
      const issue = result.error.issues[0];
      const field = issue.path.join(".");
      throw new ValidationError(field ? `${field}: ${issue.message}` : issue.message);
    }
    return result.data;
  }
}
