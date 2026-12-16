import type { Expense } from "./Expense.js";
import type { IBudgetFacade } from "./IBudgetFacade.js";
import type { BudgetService } from "./BudgetService.js";
import type { PhaseBudget } from "./PhaseBudget.js";
import type { PhaseCostSummary } from "./PhaseCostSummary.js";
import type { ProjectBudgetSummary } from "./ProjectBudgetSummary.js";

/** Public facade: other modules use only its interface. */
export class BudgetFacade implements IBudgetFacade {
  public constructor(private readonly service: BudgetService) {}

  public setPhaseBudget(actorId: number, phaseId: number, amountCents: number): Promise<PhaseBudget> {
    return this.service.setPhaseBudget(actorId, phaseId, amountCents);
  }

  public recordExpense(actorId: number, phaseId: number, amountCents: number, category: string, date: string, description: string, invoiceId?: number): Promise<Expense> {
    return this.service.recordExpense(actorId, phaseId, amountCents, category, date, description, invoiceId);
  }

  public confirmExpense(actorId: number, expenseId: number): Promise<Expense> {
    return this.service.confirmExpense(actorId, expenseId);
  }

  public disputeExpense(actorId: number, expenseId: number, reason: string): Promise<Expense> {
    return this.service.disputeExpense(actorId, expenseId, reason);
  }

  public correctExpense(actorId: number, expenseId: number, amountCents: number, category: string, date: string, description: string, invoiceId?: number): Promise<Expense> {
    return this.service.correctExpense(actorId, expenseId, amountCents, category, date, description, invoiceId);
  }

  public listExpenses(actorId: number, projectId: number): Promise<Expense[]> {
    return this.service.listExpenses(actorId, projectId);
  }

  public getPhaseCostSummary(phaseId: number): Promise<PhaseCostSummary> {
    return this.service.getPhaseCostSummary(phaseId);
  }

  public getPhaseCostSummaryForUser(actorId: number, phaseId: number): Promise<PhaseCostSummary> {
    return this.service.getPhaseCostSummaryForUser(actorId, phaseId);
  }

  public getProjectBudgetSummary(actorId: number, projectId: number): Promise<ProjectBudgetSummary> {
    return this.service.getProjectBudgetSummary(actorId, projectId);
  }
}
