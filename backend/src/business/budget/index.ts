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
import { LocalFileStorage } from "../../data/shared/LocalFileStorage.js";

const budgetService = new BudgetService(
  new ExpenseRepository(),
  new BudgetRepository(),
  projectsFacade,
  new PercentageAlertStrategy(),
  SharedEventBus.getInstance(),
  new LocalFileStorage(),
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
  bus.subscribe("ProjectInvitationCreated", notificationService.onProjectInvitationCreated);
  bus.subscribe("ProjectMemberAdded", notificationService.onProjectMemberAdded);
  bus.subscribe("PhaseSubmitted", notificationService.onPhaseSubmitted);
  bus.subscribe("PhaseApproved", notificationService.onPhaseApproved);
  bus.subscribe("CorrectionRequested", notificationService.onCorrectionRequested);
  bus.subscribe("TaskAssigned", notificationService.onTaskAssigned);
  bus.subscribe("TaskCompleted", notificationService.onTaskCompleted);
}
