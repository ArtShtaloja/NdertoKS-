import type { PhaseBudgetRecord } from "../../data/budget/PhaseBudgetRecord.js";

export type BudgetStatus = "OPEN" | "CLOSED";

export class PhaseBudget {
  public readonly id: number;
  public readonly phaseId: number;
  public readonly plannedAmountCents: number;
  public readonly status: BudgetStatus;

  public constructor(record: PhaseBudgetRecord) {
    this.id = record.id;
    this.phaseId = record.phaseId;
    this.plannedAmountCents = record.plannedAmountCents;
    this.status = record.status;
  }
}
