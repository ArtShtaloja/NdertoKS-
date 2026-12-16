export type BudgetIndicator = "WITHIN_BUDGET" | "NEAR_LIMIT" | "OVER_BUDGET";

export interface PhaseCostSummary {
  planned: number;
  spent: number;
  remaining: number;
  status: BudgetIndicator;
}
