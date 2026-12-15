// TEMPORARY. B has not committed business/budget/IBudgetFacade.ts yet (AGENTS.md §5), so the two
// types below repeat only what A uses from it: PhaseCostSummary from DDD §1.3 and SAD §4.4, and the
// one method getPhaseCostSummary. When B commits IBudgetFacade, delete this file and import
// IBudgetFacade and PhaseCostSummary from "../../budget/IBudgetFacade.js" instead.

/** Planned and spent money of one phase, in euro cents (SAD §4.4). */
export interface PhaseCostSummary {
  planned: number;
  spent: number;
  remaining: number;
  status: "WITHIN_BUDGET" | "NEAR_LIMIT" | "OVER_BUDGET";
}

/** The one method of IBudgetFacade that the phases module calls. */
export interface PhaseCostSource {
  getPhaseCostSummary(phaseId: number): Promise<PhaseCostSummary>;
}

/** Returns fixed values (no budget yet) until B's BudgetFacade is ready. */
export class BudgetFacadeStub implements PhaseCostSource {
  public async getPhaseCostSummary(_phaseId: number): Promise<PhaseCostSummary> {
    return { planned: 0, spent: 0, remaining: 0, status: "WITHIN_BUDGET" };
  }
}
