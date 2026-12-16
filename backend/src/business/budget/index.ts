import type { EventBus } from "../shared/EventBus.js";
import { EventBus as SharedEventBus } from "../shared/EventBus.js";
import { BudgetRepository } from "../../data/budget/BudgetRepository.js";
import { ExpenseRepository } from "../../data/budget/ExpenseRepository.js";
import { projectsFacade } from "../projects/index.js";
import { BudgetFacade } from "./BudgetFacade.js";
import { BudgetService } from "./BudgetService.js";
import { PercentageAlertStrategy } from "./PercentageAlertStrategy.js";
import { PhaseApprovedHandler } from "./PhaseApprovedHandler.js";
import { NotificationRepository } from "../../data/shared/NotificationRepository.js";
import { NotificationService } from "../shared/NotificationService.js";

const budgetService = new BudgetService(
  new ExpenseRepository(),
  new BudgetRepository(),
  projectsFacade,
  new PercentageAlertStrategy(),
  SharedEventBus.getInstance(),
);

export const budgetFacade = new BudgetFacade(budgetService);

/** Called once at startup by app.ts. Subscribe this module's event handlers here. */
export function registerEventHandlers(bus: EventBus): void {
  const handler = new PhaseApprovedHandler(budgetService);
  bus.subscribe("PhaseApproved", (event) => handler.handle(event));
  const notificationService = new NotificationService(new NotificationRepository());
  bus.subscribe("BudgetThresholdReached", notificationService.onBudgetThreshold);
  bus.subscribe("ExpenseRecorded", notificationService.onExpenseRecorded);
  bus.subscribe("ExpenseDisputed", notificationService.onExpenseDisputed);
}
