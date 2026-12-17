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

  public onProjectInvitationCreated = (event: EventOf<"ProjectInvitationCreated">): Promise<void> =>
    this.notifications.createForUser(event.projectId, event.inviteeId, "PROJECT_INVITATION");

  public onProjectMemberAdded = (event: EventOf<"ProjectMemberAdded">): Promise<void> =>
    this.notifications.createForUser(event.projectId, event.ownerId, "PROJECT_MEMBER_ADDED");

  public onPhaseSubmitted = (event: EventOf<"PhaseSubmitted">): Promise<void> =>
    this.notifications.createForProjectRoles(event.projectId, ["OWNER"], "PHASE_SUBMITTED", event.phaseId);

  public onPhaseApproved = (event: EventOf<"PhaseApproved">): Promise<void> =>
    this.notifications.createForProjectRoles(event.projectId, ["COMPANY"], "PHASE_APPROVED", event.phaseId);

  public onCorrectionRequested = (event: EventOf<"CorrectionRequested">): Promise<void> =>
    this.notifications.createForProjectRoles(event.projectId, ["COMPANY"], "CORRECTION_REQUESTED", event.phaseId);

  public onTaskAssigned = (event: EventOf<"TaskAssigned">): Promise<void> =>
    this.notifications.createForTaskAssignee(event.taskId);

  public onTaskCompleted = async (event: EventOf<"TaskCompleted">): Promise<void> => {
    const [context] = await this.notifications.findTaskPhase(event.taskId);
    if (context) await this.notifications.createForProjectRoles(context.projectId, ["OWNER", "COMPANY"], "TASK_COMPLETED", event.phaseId);
  };
}
