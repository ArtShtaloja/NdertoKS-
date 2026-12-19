import type { Request, Response } from "express";
import { z } from "zod";
import type { IProjectsFacade, ProjectRole } from "../../business/projects/IProjectsFacade.js";
import type { AuthService } from "../../business/shared/AuthService.js";
import { ValidationError } from "../../business/shared/ValidationError.js";

const MAX_INT = 2147483647;
const id = z.coerce.number().int().positive().max(MAX_INT);

function isRealDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(isRealDate, "This date does not exist.");
const createSchema = z.object({
  name: z.string().max(160),
  address: z.string().max(255),
  municipality: z.string().max(120),
  plannedEndDate: isoDate,
});
const inviteSchema = z.object({
  email: z.string().trim().email().max(255),
  role: z.enum(["COMPANY", "ARCHITECT", "WORKER"]),
  companyMemberId: id.optional(),
});
const companyAssignmentSchema = z.object({ companyMemberId: id });

/** HTTP adapter for the projects module. Business rules stay in ProjectService. */
export class ProjectController {
  public constructor(
    private readonly facade: IProjectsFacade,
    private readonly auth: AuthService,
  ) {}

  public create = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const body = this.parse(createSchema, request.body);
    const project = await this.facade.createProject(
      actorId,
      body.name,
      body.address,
      body.municipality,
      body.plannedEndDate,
    );
    response.status(201).json(project);
  };

  public listMyProjects = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    response.json(await this.facade.listMyProjects(actorId));
  };

  public capabilities = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    response.json({ canCreateProject: await this.facade.canCreateProject(actorId) });
  };

  public listMyInvitations = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    response.json(await this.facade.listMyInvitations(actorId));
  };

  public listMembers = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const projectId = this.parse(id, request.params.projectId);
    response.json(await this.facade.listProjectMembers(actorId, projectId));
  };

  public invite = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const projectId = this.parse(id, request.params.projectId);
    const body = this.parse(inviteSchema, request.body);
    response.status(201).json(await this.facade.inviteMember(actorId, projectId, body.email, body.role as ProjectRole, body.companyMemberId));
  };

  public assignWorkerToCompany = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const projectId = this.parse(id, request.params.projectId);
    const memberId = this.parse(id, request.params.memberId);
    const body = this.parse(companyAssignmentSchema, request.body);
    await this.facade.assignWorkerToCompany(actorId, projectId, memberId, body.companyMemberId);
    response.status(204).end();
  };

  public accept = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const invitationId = this.parse(id, request.params.invitationId);
    response.status(201).json(await this.facade.acceptInvitation(actorId, invitationId));
  };

  public revoke = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const invitationId = this.parse(id, request.params.invitationId);
    await this.facade.revokeInvitation(actorId, invitationId);
    response.status(204).end();
  };

  public remove = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const projectId = this.parse(id, request.params.projectId);
    const memberId = this.parse(id, request.params.memberId);
    await this.facade.removeMember(actorId, projectId, memberId);
    response.status(204).end();
  };

  private actorId(request: Request, response: Response): number | null {
    const header = request.headers.authorization;
    if (header?.startsWith("Bearer ")) {
      try {
        return this.auth.getCurrentUserId(header.slice("Bearer ".length));
      } catch {
        // Falls through to 401 below.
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
