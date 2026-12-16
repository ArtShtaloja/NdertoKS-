import type { Request, Response } from "express";
import { z } from "zod";
import type { IBudgetFacade } from "../../business/budget/IBudgetFacade.js";
import type { AuthService } from "../../business/shared/AuthService.js";
import { ValidationError } from "../../business/shared/ValidationError.js";

const MAX_INT = 2147483647;
const id = z.coerce.number().int().positive().max(MAX_INT);
const expenseBody = z.object({
  amountCents: z.number().int().positive().max(MAX_INT),
  category: z.string().max(120),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  description: z.string().max(5000),
  invoiceId: z.number().int().positive().max(MAX_INT).optional(),
});
const disputeBody = z.object({ reason: z.string().max(2000) });

/** HTTP endpoints for recording and reviewing expenses. */
export class ExpenseController {
  public constructor(private readonly facade: IBudgetFacade, private readonly auth: AuthService) {}

  public record = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const phaseId = this.parse(id, request.params.phaseId);
    const body = this.parse(expenseBody, request.body);
    response.status(201).json(await this.facade.recordExpense(actorId, phaseId, body.amountCents, body.category, body.date, body.description, body.invoiceId));
  };

  public list = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const projectId = this.parse(id, request.params.projectId);
    response.json(await this.facade.listExpenses(actorId, projectId));
  };

  public confirm = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const expenseId = this.parse(id, request.params.expenseId);
    response.json(await this.facade.confirmExpense(actorId, expenseId));
  };

  public dispute = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const expenseId = this.parse(id, request.params.expenseId);
    const body = this.parse(disputeBody, request.body);
    response.json(await this.facade.disputeExpense(actorId, expenseId, body.reason));
  };

  public correct = async (request: Request, response: Response): Promise<void> => {
    const actorId = this.actorId(request, response);
    if (actorId === null) return;
    const expenseId = this.parse(id, request.params.expenseId);
    const body = this.parse(expenseBody, request.body);
    response.json(await this.facade.correctExpense(actorId, expenseId, body.amountCents, body.category, body.date, body.description, body.invoiceId));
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
