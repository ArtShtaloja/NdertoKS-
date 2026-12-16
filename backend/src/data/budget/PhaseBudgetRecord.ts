export interface PhaseBudgetRecord {
  id: number;
  phaseId: number;
  plannedAmountCents: number;
  status: "OPEN" | "CLOSED";
}
