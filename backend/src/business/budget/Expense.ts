import type { ExpenseRecord } from "../../data/budget/ExpenseRecord.js";

export type ExpenseStatus = "RECORDED" | "CONFIRMED" | "DISPUTED";

export class Expense {
  public readonly id: number;
  public readonly phaseId: number;
  public readonly amountCents: number;
  public readonly category: string;
  public readonly date: string;
  public readonly description: string;
  public readonly status: ExpenseStatus;
  public readonly disputeReason: string | null;
  public readonly invoiceId: number | null;

  public constructor(record: ExpenseRecord) {
    this.id = record.id;
    this.phaseId = record.phaseId;
    this.amountCents = record.amountCents;
    this.category = record.category;
    this.date = record.date;
    this.description = record.description;
    this.status = record.status;
    this.disputeReason = record.disputeReason;
    this.invoiceId = record.invoiceId;
  }
}
