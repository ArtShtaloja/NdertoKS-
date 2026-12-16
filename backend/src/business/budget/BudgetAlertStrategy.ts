export interface BudgetAlertStrategy {
  findCrossedThresholds(previousSpent: number, currentSpent: number, planned: number): number[];
}
