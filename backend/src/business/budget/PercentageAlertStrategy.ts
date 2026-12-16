import type { BudgetAlertStrategy } from "./BudgetAlertStrategy.js";

/** Detects when spending first reaches the configured 80% and 100% thresholds. */
export class PercentageAlertStrategy implements BudgetAlertStrategy {
  public findCrossedThresholds(previousSpent: number, currentSpent: number, planned: number): number[] {
    if (planned <= 0 || currentSpent <= previousSpent) return [];
    return [80, 100].filter((percent) => previousSpent * 100 < planned * percent && currentSpent * 100 >= planned * percent);
  }
}
