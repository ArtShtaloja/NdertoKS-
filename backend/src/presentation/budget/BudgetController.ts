import type { Request, Response } from "express";
import { z } from "zod";
import type { IBudgetFacade } from "../../business/budget/IBudgetFacade.js";
import type { AuthService } from "../../business/shared/AuthService.js";
import { ValidationError } from "../../business/shared/ValidationError.js";

const MAX_INT = 2147483647;
const id = z.coerce.number().int().positive().max(MAX_INT);
const amount = z.number().int().positive().max(MAX_INT);
const budgetSchema = z.object({ amountCents: amount });

/** HTTP endpoints for planned budgets and cost summaries. */
export class BudgetController {
  public constructor(private readonly facade: IBudgetFacade, private readonly auth: AuthService) {}

  public setPhaseBudget = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const phaseId = this.parse(id, request.params.phaseId);
    const body = this.parse(budgetSchema, request.body);
    response.json(await this.facade.setPhaseBudget(actorId, phaseId, body.amountCents));
  };

  public getPhaseCostSummary = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const phaseId = this.parse(id, request.params.phaseId);
    response.json(await this.facade.getPhaseCostSummaryForUser(actorId, phaseId));
  };

  public getProjectBudgetSummary = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const projectId = this.parse(id, request.params.projectId);
    response.json(await this.facade.getProjectBudgetSummary(actorId, projectId));
  };

  private actorId(request: Request, response: Response): number | null {
    const header = request.headers.authorization;
    if (header?.startsWith("Bearer ")) {
      try { return this.auth.getCurrentUserId(header.slice("Bearer ".length)); } catch { /* invalid token */ }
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
