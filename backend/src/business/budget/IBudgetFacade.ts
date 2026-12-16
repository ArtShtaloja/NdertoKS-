import type { Expense } from "./Expense.js";
import type { PhaseBudget } from "./PhaseBudget.js";
import type { PhaseCostSummary } from "./PhaseCostSummary.js";
import type { ProjectBudgetSummary } from "./ProjectBudgetSummary.js";

/** Public contract for the budget module (SAD §4.4 and DDD §1.3). */
export interface IBudgetFacade {
  setPhaseBudget(actorId: number, phaseId: number, amountCents: number): Promise<PhaseBudget>;
  recordExpense(
    actorId: number,
    phaseId: number,
    amountCents: number,
    category: string,
    date: string,
    description: string,
    invoiceId?: number,
  ): Promise<Expense>;
  confirmExpense(actorId: number, expenseId: number): Promise<Expense>;
  disputeExpense(actorId: number, expenseId: number, reason: string): Promise<Expense>;
  correctExpense(
    actorId: number,
    expenseId: number,
    amountCents: number,
    category: string,
    date: string,
    description: string,
    invoiceId?: number,
  ): Promise<Expense>;
  listExpenses(actorId: number, projectId: number): Promise<Expense[]>;
  /** Trusted internal call: A checks the user's role before requesting phase costs. */
  getPhaseCostSummary(phaseId: number): Promise<PhaseCostSummary>;
  getPhaseCostSummaryForUser(actorId: number, phaseId: number): Promise<PhaseCostSummary>;
  getProjectBudgetSummary(actorId: number, projectId: number): Promise<ProjectBudgetSummary>;
}
