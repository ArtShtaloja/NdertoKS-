import type { BudgetRepository } from "../../data/budget/BudgetRepository.js";
import type { ExpenseRecord } from "../../data/budget/ExpenseRecord.js";
import type { ExpenseRepository } from "../../data/budget/ExpenseRepository.js";
import type { IProjectsFacade } from "../projects/IProjectsFacade.js";
import { ConflictError } from "../shared/ConflictError.js";
import type { DomainEvent } from "../shared/DomainEvent.js";
import type { FileStorage } from "../shared/FileStorage.js";
import type { EventBus } from "../shared/EventBus.js";
import { NotFoundError } from "../shared/NotFoundError.js";
import { ValidationError } from "../shared/ValidationError.js";
import type { BudgetAlertStrategy } from "./BudgetAlertStrategy.js";
import { Expense } from "./Expense.js";
import { PhaseBudget } from "./PhaseBudget.js";
import type { PhaseCostSummary } from "./PhaseCostSummary.js";
import type { ProjectBudgetSummary } from "./ProjectBudgetSummary.js";

const VALID_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Business rules for budgets and expenses (SAD §4.4, DDD §1.3 and §2.2). */
export class BudgetService {
  public constructor(
    private readonly expenses: ExpenseRepository,
    private readonly budgets: BudgetRepository,
    private readonly projects: IProjectsFacade,
    private readonly alerts: BudgetAlertStrategy,
    private readonly bus: EventBus,
    private readonly files: FileStorage,
  ) {}

  public async setPhaseBudget(actorId: number, phaseId: number, amountCents: number): Promise<PhaseBudget> {
    const context = await this.requirePhase(phaseId);
    await this.projects.assertProjectRole(context.projectId, actorId, ["OWNER"]);
    if (context.status === "APPROVED") throw new ConflictError("An approved phase cannot have its budget changed.");
    this.requirePositiveAmount(amountCents);

    const current = await this.budgets.findByPhase(phaseId);
    if (!current) return new PhaseBudget(await this.budgets.insert(phaseId, amountCents));
    if (current.status !== "OPEN") throw new ConflictError("A closed phase budget cannot be changed.");
    const updated = await this.budgets.updateAmount(phaseId, amountCents);
    if (!updated) throw new ConflictError("The phase budget was closed by another request.");
    return new PhaseBudget(updated);
  }

  public async recordExpense(
    actorId: number,
    phaseId: number,
    amountCents: number,
    category: string,
    date: string,
    description: string,
    invoiceId?: number,
  ): Promise<Expense> {
    const context = await this.requirePhase(phaseId);
    await this.projects.assertProjectRole(context.projectId, actorId, ["COMPANY"]);
    const budget = await this.requireOpenBudget(phaseId);
    this.validateExpense(amountCents, category, date, description, invoiceId);
    if (invoiceId !== undefined) await this.files.assertBelongsToProject(invoiceId, context.projectId, "INVOICE");
    const before = await this.expenses.sumByPhase(phaseId);
    const record = await this.expenses.insert({
      phaseId, amountCents, category: category.trim(), date, description: description.trim(),
      status: "RECORDED", disputeReason: null, invoiceId: invoiceId ?? null,
    });
    const after = before + amountCents;
    await this.bus.publish({ type: "ExpenseRecorded", expenseId: record.id, phaseId, amountCents });
    await this.publishThresholds(phaseId, before, after, budget.plannedAmountCents);
    return new Expense(record);
  }

  public async confirmExpense(actorId: number, expenseId: number): Promise<Expense> {
    const record = await this.requireExpense(expenseId);
    const context = await this.requirePhase(record.phaseId);
    await this.projects.assertProjectRole(context.projectId, actorId, ["OWNER"]);
    this.requireStatus(record, "RECORDED");
    const updated = { ...record, status: "CONFIRMED" as const };
    if (!(await this.expenses.update(updated, record.status))) throw new ConflictError("The expense changed before it could be confirmed.");
    return new Expense(updated);
  }

  public async disputeExpense(actorId: number, expenseId: number, reason: string): Promise<Expense> {
    const record = await this.requireExpense(expenseId);
    const context = await this.requirePhase(record.phaseId);
    await this.projects.assertProjectRole(context.projectId, actorId, ["OWNER"]);
    this.requireStatus(record, "RECORDED");
    const text = reason.trim();
    if (!text) throw new ValidationError("A reason is required to dispute an expense.");
    const updated = { ...record, status: "DISPUTED" as const, disputeReason: text };
    if (!(await this.expenses.update(updated, record.status))) throw new ConflictError("The expense changed before it could be disputed.");
    await this.bus.publish({ type: "ExpenseDisputed", expenseId, reason: text });
    return new Expense(updated);
  }

  public async correctExpense(
    actorId: number,
    expenseId: number,
    amountCents: number,
    category: string,
    date: string,
    description: string,
    invoiceId?: number,
  ): Promise<Expense> {
    const record = await this.requireExpense(expenseId);
    const context = await this.requirePhase(record.phaseId);
    await this.projects.assertProjectRole(context.projectId, actorId, ["COMPANY"]);
    this.requireStatus(record, "DISPUTED");
    const budget = await this.requireOpenBudget(record.phaseId);
    this.validateExpense(amountCents, category, date, description, invoiceId);
    if (invoiceId !== undefined) await this.files.assertBelongsToProject(invoiceId, context.projectId, "INVOICE");
    const before = await this.expenses.sumByPhase(record.phaseId);
    const updated: ExpenseRecord = {
      ...record, amountCents, category: category.trim(), date, description: description.trim(),
      status: "RECORDED", disputeReason: null, invoiceId: invoiceId ?? record.invoiceId,
    };
    if (!(await this.expenses.update(updated, record.status))) throw new ConflictError("The expense changed before it could be corrected.");
    const after = before - record.amountCents + amountCents;
    await this.bus.publish({ type: "ExpenseRecorded", expenseId, phaseId: record.phaseId, amountCents });
    await this.publishThresholds(record.phaseId, before, after, budget.plannedAmountCents);
    return new Expense(updated);
  }

  public async listExpenses(actorId: number, projectId: number): Promise<Expense[]> {
    await this.projects.assertProjectRole(projectId, actorId, ["OWNER", "COMPANY"]);
    return (await this.expenses.findByProject(projectId)).map((record) => new Expense(record));
  }

  /** Used by phases after its own role check; this cross-module method is intentionally trusted. */
  public async getPhaseCostSummary(phaseId: number): Promise<PhaseCostSummary> {
    return this.buildPhaseCostSummary(phaseId);
  }

  public async getPhaseCostSummaryForUser(actorId: number, phaseId: number): Promise<PhaseCostSummary> {
    const context = await this.requirePhase(phaseId);
    await this.projects.assertProjectRole(context.projectId, actorId, ["OWNER", "COMPANY"]);
    return this.buildPhaseCostSummary(phaseId);
  }

  public async getProjectBudgetSummary(actorId: number, projectId: number): Promise<ProjectBudgetSummary> {
    await this.projects.assertProjectRole(projectId, actorId, ["OWNER", "COMPANY"]);
    const phaseBudgets = await this.budgets.findByProject(projectId);
    const phases: ProjectBudgetSummary["phases"] = [];
    for (const phase of phaseBudgets) {
      const costs = await this.buildPhaseCostSummary(phase.phaseId);
      phases.push({ phaseId: phase.phaseId, phaseName: phase.phaseName, ...costs });
    }
    const planned = phases.reduce((sum, phase) => sum + phase.planned, 0);
    const spent = phases.reduce((sum, phase) => sum + phase.spent, 0);
    return {
      projectId,
      planned,
      spent,
      remaining: planned - spent,
      phases,
      categories: await this.expenses.sumByCategory(projectId),
    };
  }

  public async closePhaseBudget(phaseId: number): Promise<void> {
    await this.budgets.close(phaseId);
  }

  private async buildPhaseCostSummary(phaseId: number): Promise<PhaseCostSummary> {
    const phase = await this.requirePhase(phaseId);
    const budget = await this.budgets.findByPhase(phaseId);
    const spent = await this.expenses.sumByPhase(phaseId);
    const planned = budget?.plannedAmountCents ?? 0;
    return { planned, spent, remaining: planned - spent, status: this.indicator(spent, planned) };
  }

  private async requirePhase(phaseId: number): Promise<{ projectId: number; status: string; name: string }> {
    const phase = await this.budgets.findPhaseContext(phaseId);
    if (!phase) throw new NotFoundError("The phase does not exist.");
    return phase;
  }

  private async requireOpenBudget(phaseId: number): Promise<NonNullable<Awaited<ReturnType<BudgetRepository["findByPhase"]>>>> {
    const budget = await this.budgets.findByPhase(phaseId);
    if (!budget) throw new NotFoundError("Set a budget for this phase before recording expenses.");
    if (budget.status !== "OPEN") throw new ConflictError("This phase budget is closed.");
    return budget;
  }

  private async requireExpense(expenseId: number): Promise<ExpenseRecord> {
    const expense = await this.expenses.findById(expenseId);
    if (!expense) throw new NotFoundError("The expense does not exist.");
    return expense;
  }

  private requireStatus(expense: ExpenseRecord, expected: ExpenseRecord["status"]): void {
    if (expense.status !== expected) throw new ConflictError(`Only ${expected} expenses can be changed this way.`);
  }

  private requirePositiveAmount(amountCents: number): void {
    if (!Number.isInteger(amountCents) || amountCents <= 0 || amountCents > 2147483647) {
      throw new ValidationError("The amount must be a positive whole number of euro cents.");
    }
  }

  private validateExpense(amountCents: number, category: string, date: string, description: string, invoiceId?: number): void {
    this.requirePositiveAmount(amountCents);
    if (!category.trim() || category.trim().length > 120) throw new ValidationError("Enter a category of up to 120 characters.");
    if (!description.trim()) throw new ValidationError("The expense description is required.");
    if (!VALID_DATE.test(date) || !isRealDate(date)) throw new ValidationError("Enter a valid date in YYYY-MM-DD format.");
    if (invoiceId !== undefined && (!Number.isInteger(invoiceId) || invoiceId <= 0)) throw new ValidationError("The invoice id is not valid.");
  }

  private indicator(spent: number, planned: number): PhaseCostSummary["status"] {
    if (planned <= 0 || spent * 100 < planned * 80) return "WITHIN_BUDGET";
    return spent <= planned ? "NEAR_LIMIT" : "OVER_BUDGET";
  }

  private async publishThresholds(phaseId: number, before: number, after: number, planned: number): Promise<void> {
    for (const percent of this.alerts.findCrossedThresholds(before, after, planned)) {
      const event: DomainEvent = { type: "BudgetThresholdReached", phaseId, percent: percent as 80 | 100 };
      await this.bus.publish(event);
    }
  }
}

function isRealDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
