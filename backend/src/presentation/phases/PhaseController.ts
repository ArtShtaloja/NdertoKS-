import type { Request, Response } from "express";
import { z } from "zod";
import type { IPhasesFacade } from "../../business/phases/IPhasesFacade.js";
import type { AuthService } from "../../business/shared/AuthService.js";
import { ValidationError } from "../../business/shared/ValidationError.js";

const MAX_INT = 2147483647;

/** False for dates that do not exist, e.g. 2026-02-31 (JavaScript would turn it into 3 March). */
function isRealDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** A real calendar date written as YYYY-MM-DD. */
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the format YYYY-MM-DD.")
  .refine(isRealDate, "This date does not exist.");

const id = z.coerce.number().int().positive().max(MAX_INT);

// The schemas check only the shape and the limits of the database columns. The business rules
// (empty name, start after end, empty comment, ...) are checked by PhaseService, in the op-spec order.
const createSchema = z.object({
  projectId: z.number().int().positive().max(MAX_INT),
  name: z.string().max(120),
  order: z.number().max(MAX_INT),
  plannedStart: isoDate,
  plannedEnd: isoDate,
});

const reportSchema = z.object({
  description: z.string().max(2000),
  photoIds: z.array(z.number().int().positive().max(MAX_INT)).max(20).default([]),
});

const approveSchema = z.object({ comment: z.string().max(2000).optional() });

const correctionSchema = z.object({ comment: z.string().max(2000) });

/**
 * HTTP for the phases module (DDD §1.2 I). Every route needs `Authorization: Bearer <token>`.
 * The controller has no business rules: it reads the request, calls the facade and sends JSON.
 * Errors from the facade reach errorHandler.ts, which turns them into HTTP codes.
 */
export class PhaseController {
  public constructor(
    private readonly facade: IPhasesFacade,
    private readonly auth: AuthService,
  ) {}

  public create = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const body = this.parse(createSchema, request.body);
    const phase = await this.facade.createPhase(
      actorId,
      body.projectId,
      body.name,
      body.order,
      body.plannedStart,
      body.plannedEnd,
    );
    response.status(201).json(phase);
  };

  public start = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const phaseId = this.parse(id, request.params.phaseId);
    response.json(await this.facade.startPhase(actorId, phaseId));
  };

  public addReport = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const phaseId = this.parse(id, request.params.phaseId);
    const body = this.parse(reportSchema, request.body);
    response.status(201).json(await this.facade.addProgressReport(actorId, phaseId, body.description, body.photoIds));
  };

  public submit = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const phaseId = this.parse(id, request.params.phaseId);
    response.json(await this.facade.submitForApproval(actorId, phaseId));
  };

  public approve = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const phaseId = this.parse(id, request.params.phaseId);
    const body = this.parse(approveSchema, request.body ?? {});
    response.status(201).json(await this.facade.approvePhase(actorId, phaseId, body.comment));
  };

  public requestCorrection = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const phaseId = this.parse(id, request.params.phaseId);
    const body = this.parse(correctionSchema, request.body);
    response.status(201).json(await this.facade.requestCorrection(actorId, phaseId, body.comment));
  };

  public getDetail = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const phaseId = this.parse(id, request.params.phaseId);
    response.json(await this.facade.getPhaseDetail(actorId, phaseId));
  };

  public getOverview = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const projectId = this.parse(id, request.query.projectId);
    response.json(await this.facade.getProjectOverview(actorId, projectId));
  };

  /**
   * The logged-in user's id from the JWT. If the header is missing or the token is invalid, forged
   * or expired, it answers 401 itself and returns null, so the facade is never called.
   */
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

  /** Checks a value against a schema; a wrong shape becomes a 400 with the first problem found. */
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
