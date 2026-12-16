import type { NotificationRepository } from "../../data/shared/NotificationRepository.js";
import type { EventOf } from "./DomainEvent.js";

/** Persists budget events for the project members who need to act on them. */
export class NotificationService {
  public constructor(private readonly notifications: NotificationRepository) {}

  public onBudgetThreshold = (event: EventOf<"BudgetThresholdReached">): Promise<void> =>
    this.notifications.createForPhaseRoles(event.phaseId, ["OWNER", "COMPANY"], "BUDGET_THRESHOLD", event.percent);

  public onExpenseRecorded = (event: EventOf<"ExpenseRecorded">): Promise<void> =>
    this.notifications.createForPhaseRoles(event.phaseId, ["OWNER"], "EXPENSE_RECORDED", null, event.expenseId);

  public onExpenseDisputed = async (event: EventOf<"ExpenseDisputed">): Promise<void> => {
    const [expense] = await this.notifications.findPhaseForExpense(event.expenseId);
    if (expense) await this.notifications.createForPhaseRoles(expense.phaseId, ["COMPANY"], "EXPENSE_DISPUTED", null, event.expenseId);
  };
}
