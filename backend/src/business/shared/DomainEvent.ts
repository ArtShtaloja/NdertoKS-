/**
 * Every event in the shared event catalog (DDD §4.5). The `type` field names the event; the other
 * fields are the event's data. Roles are plain text because business/shared imports nothing from
 * the modules.
 */
export type DomainEvent =
  | { type: "ProjectInvitationCreated"; projectId: number; invitationId: number; inviteeId: number; role: "COMPANY" | "ARCHITECT" | "WORKER" }
  | { type: "ProjectMemberAdded"; projectId: number; ownerId: number; userId: number; role: "COMPANY" | "ARCHITECT" | "WORKER" }
  | { type: "ProjectMemberRemoved"; projectId: number; memberId: number; userId: number; role: "COMPANY" | "ARCHITECT" | "WORKER" }
  | { type: "ProjectWorkerCompanyChanged"; projectId: number; workerId: number; fromCompanyMemberId: number | null; toCompanyMemberId: number }
  | { type: "PhaseSubmitted"; phaseId: number; projectId: number }
  | { type: "PhaseApproved"; phaseId: number; projectId: number; ownerId: number }
  | { type: "CorrectionRequested"; phaseId: number; projectId: number; comment: string }
  | { type: "ExpenseRecorded"; expenseId: number; phaseId: number; amountCents: number }
  | { type: "ExpenseDisputed"; expenseId: number; reason: string }
  | { type: "BudgetThresholdReached"; phaseId: number; percent: 80 | 100 }
  | { type: "TaskAssigned"; taskId: number; workerId: number }
  | { type: "TaskCompleted"; taskId: number; phaseId: number };

export type EventType = DomainEvent["type"];

/** The event with the given type, e.g. EventOf<"PhaseApproved">. */
export type EventOf<T extends EventType> = Extract<DomainEvent, { type: T }>;
