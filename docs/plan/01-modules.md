# The Four Modules

Each module passes the course test:
- It has its own domain concepts.
- It has a lifecycle with states and transitions (needed for DeSCRIPTR S and T).
- It provides or uses a service of another module.
- It is not auth, a one-model CRUD or a layer.

## Module D: Projekti & Anëtarësia (Projects & Membership) · `projects`

**Responsibility:**
- Creates the building project and maintains its basic details.
- Invites existing users by email and assigns project roles.
- Tracks membership (`ACTIVE` → `REMOVED`) and invitation (`INVITED` / `REVOKED`) states, and enforces project-level access.
- Provides project membership and role checks to the other modules through `ProjectsFacade`.

**Concepts:** Project, project membership (role, status, joinedAt), invitation.

**Membership and invitation states:**
- `ProjectMember`: `ACTIVE` → `REMOVED` when the owner removes a member.
- `Invitation`: `INVITED` → `REVOKED` when the authorized inviter cancels it.
- When an invitee accepts, the invitation keeps `status = INVITED` and receives `acceptedAt`; the system creates a separate `ProjectMember` with `status = ACTIVE`. Other pending invitations for that user in the project are revoked.
- The owner can invite companies and architects, and can invite a worker on behalf of an active company. A company can invite only its own workers and revoke only its sponsored worker invitations. Only the owner removes members and assigns a worker to a company. Each member's role is limited to the four roles in this plan.

**Provided services (`ProjectsFacade`):**

| Operation | Pre | Post |
|---|---|---|
| `createProject(actorId, name, address, municipality, plannedEndDate)` | caller authenticated | project exists; caller is OWNER and an ACTIVE member |
| `inviteMember(actorId, projectId, email, role, companyMemberId?)` | caller is authorized owner/company inviter; email belongs to a user; role is allowed for that caller | invitation exists in INVITED state |
| `acceptInvitation(actorId, invitationId)` | caller matches an unaccepted INVITED invitation; caller is not already an active member; sponsoring company, if any, is still active | `acceptedAt` is set while invitation status remains INVITED; an ACTIVE membership is created; other pending invitations for that user in the project become REVOKED |
| `revokeInvitation(actorId, invitationId)` | caller is authorized inviter; state INVITED | invitation is REVOKED; invitee has no project access |
| `removeMember(actorId, projectId, memberId)` | caller is project OWNER; member is ACTIVE and not the owner; if the target is a company, it has no active workers assigned | membership becomes REMOVED |
| `listMyProjects(userId)` | caller is that user | only projects with ACTIVE membership are returned |
| `listMyInvitations(userId)` | caller is that user | only pending, unaccepted invitations addressed to that user are returned |
| `listProjectMembers(actorId, projectId)` | caller is an ACTIVE project member | active members visible to that caller and their project roles are returned |
| `assertProjectRole(projectId, userId, roles)` | project exists | succeeds only for an ACTIVE member with an allowed role; otherwise rejects |

**Required services:**
- `EventBus.publish` for `ProjectInvitationCreated` and `ProjectMemberAdded` notifications.
- `NotificationService` receives invitation and membership events.

**Own design pattern:** **Facade**. `ProjectsFacade` exposes project and membership rules to the other modules while hiding controllers, services and repositories.

**Screens:** project list/create, member list, invite form, invitation inbox and acceptance.

**Quality scenarios:**
- **Security (H, M):** a user outside a project cannot read its data, and an active worker cannot invite members or change roles.
- **Usability (M, L):** an owner can invite an existing user and assign a role in under one minute.
- **Reliability (M, M):** a revoked or removed membership loses access on the next request.

---

## Project roles (who uses the system)

Roles are assigned on each project membership, not stored globally on `User`. C authenticates the
account; D owns membership roles; Modules A, B and C call `ProjectsFacade.assertProjectRole` before
performing a project-scoped operation.

| Role | Can do |
|---|---|
| **Owner** (pronari, often abroad) | Create the project and invite members. Set the budget. See everything. Approve a phase or request a correction. Confirm or dispute expenses. |
| **Company** (kompania) | Manage phases, add progress reports, submit a phase for approval. Record expenses with invoices. Create and assign tasks. |
| **Architect** (arkitekti) | See phases, progress reports and photos (read-only). Plan uploads and inspection notes are on the cut list. |
| **Worker** (punëtori) | See their own tasks. Update task status. Upload photos. |

---

## Module A: Fazat & Aprovimi (Phases & Approval) · `phases`

**Responsibility:**
- Splits the build into phases (e.g. Themelet, Muret, Çatia).
- Records progress reports with photos.
- Runs the approval step. The company submits a finished phase, and the owner approves it or asks
  for a correction.

**Concepts:** Phase, ProgressReport, PhaseReview (decision + comment + who + when)

**Phase states and transitions:**

```mermaid
stateDiagram-v2
    [*] --> NOT_STARTED
    NOT_STARTED --> IN_PROGRESS: start (company)
    IN_PROGRESS --> AWAITING_APPROVAL: submitForApproval (company, all tasks done)
    AWAITING_APPROVAL --> APPROVED: approve (owner)
    AWAITING_APPROVAL --> CORRECTION_REQUESTED: requestCorrection (owner, comment)
    CORRECTION_REQUESTED --> AWAITING_APPROVAL: resubmit (company, correction tasks done)
    APPROVED --> [*]
```

**Provided services (`PhasesFacade`):**

| Operation | Pre | Post |
|---|---|---|
| `createPhase(actorId, projectId, name, order, plannedStart, plannedEnd)` | caller is the project's company | phase exists in NOT_STARTED |
| `startPhase(actorId, phaseId)` | status NOT_STARTED | status IN_PROGRESS |
| `addProgressReport(actorId, phaseId, text, photoIds)` | status IN_PROGRESS or CORRECTION_REQUESTED | report stored with photos |
| `submitForApproval(actorId, phaseId)` | status IN_PROGRESS or CORRECTION_REQUESTED; Tasks reports 0 open tasks | status AWAITING_APPROVAL; event `PhaseSubmitted` |
| `approvePhase(actorId, phaseId, comment?)` | status AWAITING_APPROVAL; caller is the owner | status APPROVED; review stored; event `PhaseApproved` |
| `requestCorrection(actorId, phaseId, comment)` | status AWAITING_APPROVAL; caller is the owner; comment not empty | status CORRECTION_REQUESTED; review stored; event `CorrectionRequested` |
| `getPhaseDetail(actorId, phaseId)` | `actorId` is an active project member | reports, photos, reviews, task summary; cost summary **only for the owner and company** |
| `getProjectOverview(actorId, projectId)` | `actorId` is an active project member | every phase with status and task summary; cost summary **only for the owner and company** |

**Required services:**
- `ProjectsFacade.assertProjectRole` for project access and role authorization.
- `TasksFacade.getPhaseTaskSummary(phaseId)`
- `BudgetFacade.getPhaseCostSummary(phaseId)`
- `EventBus.publish`
- the shared upload service (photos)

**Own design pattern:** **State**. Each phase status is a class that allows or refuses each action,
e.g. `AwaitingApprovalState.approve()`. State is a GoF pattern even though the professor's list
doesn't name it. The team-wide Facade and Observer cover the 2 required patterns either way.

**Screens:**
- Project overview (the owner's home screen)
- Phase list / timeline
- Phase detail: photos, reports, costs, tasks, and the Approve / Request correction buttons
- Add progress report

**Quality scenarios:**
- **Usability (H, M):** The owner, abroad, opens a submitted phase on a phone. They see its photos,
  costs and task status on one screen and approve it in under 2 minutes.
- **Security (H, L):** Only the project's owner can approve or request a correction, and only while
  the phase is AWAITING_APPROVAL. Every decision is stored with who and when.
- **Modifiability (M, M):** A required architect sign-off before owner approval can be added in 2
  working days by adding one new state class.

---

## Module B: Buxheti & Shpenzimet (Budget & Expenses) · `budget`

**Responsibility:**
- Holds the planned budget per phase.
- Records expenses with their invoices and compares spent vs. planned.
- Warns the owner when a phase nears or passes its budget.
- Lets the owner confirm or dispute each expense.
- Closes a phase's budget once that phase is approved.

**Concepts:** Expense, Invoice, the planned budget per phase

**States:**
- **Expense:** RECORDED → CONFIRMED (owner) · RECORDED → DISPUTED (owner, with reason) → RECORDED
  (company corrects it)
- **Phase budget:**
    - OPEN → CLOSED, when `PhaseApproved` arrives. No new expenses after that.
    - The calculated indicator is WITHIN_BUDGET below 80%, NEAR_LIMIT from 80% through 100%, and OVER_BUDGET above 100%.

**Provided services (`BudgetFacade`):**

| Operation | Pre | Post |
|---|---|---|
| `setPhaseBudget(actorId, phaseId, amountCents)` | caller is the owner of the phase's project; phase is not APPROVED; amount is a positive integer within the database INT limit; existing budget, if any, is OPEN | planned amount stored |
| `recordExpense(actorId, phaseId, amountCents, category, date, description, invoiceId?)` | caller is the company; amount > 0; budget OPEN | expense RECORDED; event `ExpenseRecorded`; event `BudgetThresholdReached` if 80% or 100% was crossed |
| `confirmExpense(actorId, expenseId)` / `disputeExpense(actorId, expenseId, reason)` | caller is the owner; expense RECORDED | CONFIRMED / DISPUTED |
| `correctExpense(actorId, expenseId, amountCents, category, date, description, invoiceId?)` | caller is the company; expense DISPUTED; budget OPEN | expense data is updated and status returns to RECORDED; events are published as specified in SAD §4.4 |
| `getPhaseCostSummary(phaseId)` | internal call from A after A checks the actor's project role | `{planned, spent, remaining, status}` |
| `getPhaseCostSummaryForUser(actorId, phaseId)` | caller is the owner or the company | `{planned, spent, remaining, status}` |
| `listExpenses(actorId, projectId)` | caller is the owner or a company member of the project | project expenses, newest date first |
| `getProjectBudgetSummary(actorId, projectId)` | caller is the owner or the company | totals and category sums; one phase row is returned for every project phase, including phases without a budget |

**Required services:**
- `ProjectsFacade.assertProjectRole` for project access and role authorization.
- subscribes to `PhaseApproved` and attempts to close that phase's budget; handler failures are logged by `EventBus` and are not retried
- the shared upload service (invoices)
- `EventBus.publish`

Budget never calls Phases directly. It learns about phase changes from events (see "How the modules
talk" below).

**Own design pattern:** **Strategy**. `BudgetAlertStrategy` with e.g. `PercentageAlertStrategy`
(80% / 100%). The rule can change without touching expense code.

**Implemented screen:**
- Budget overview with project totals, per-phase planned/spent/remaining amounts, indicator, expenses, category totals and invoice preview.
- Owners can set a phase budget and confirm/dispute recorded expenses. Companies can record expenses with an optional invoice and correct disputed expenses.
- The current page does not provide expense filters or a separate expense-detail screen.
- The separate client-side calendar combines phase planned-end dates, task deadlines and expense dates from the project APIs. Users can add, edit and delete their own manual events; those events are stored only in that user's browser `localStorage`, not on the server. Reminder choices are saved as event details but do not schedule notifications.

**Quality scenarios:**
- **Correctness (H, L):** A phase's "spent" always equals the sum of its expenses. Amounts are stored
  as integer euro cents, so no rounding errors.
- **Security (H, M):** Invoices and amounts are visible only to the project's owner and company,
  never to workers.
- **Performance (M, M):** The budget overview loads in under 2 seconds for a project with 1,000
  expenses.
- **Modifiability (M, L):** Changing the warning rule, e.g. to 90%, needs one new strategy class and
  no change to expense code.

---

## Module C: Detyrat & Afatet (Tasks & Deadlines) · `tasks`

**Responsibility:**
- The company breaks each phase into tasks and assigns them to workers with deadlines.
- Workers see their tasks on a phone, update progress and upload photos as proof.
- The system flags overdue tasks.
- An owner's correction request publishes `CorrectionRequested`; C's handler attempts to create a correction task. Because `EventBus` logs and swallows handler failures without retrying, the request can succeed even when the task is not created.

**Concepts:** Task, Photo (proof), assignment to a worker

**Task states:**
- TODO → IN_PROGRESS → DONE. Moving to DONE requires at least 1 photo.
- DONE → IN_PROGRESS when the company reopens it.
- **Overdue** is a flag, not a state: the deadline has passed and the task is not DONE.
- Two task types: NORMAL and CORRECTION.

**Provided services (`TasksFacade`):**

| Operation | Pre | Post |
|---|---|---|
| `createTask(phaseId, title, description, deadline, assigneeId?)` | caller in `TaskActorContext` is the company; phase not closed (not approved) | task TODO; event `TaskAssigned` if assigned |
| `assignTask(taskId, workerId)` | caller in `TaskActorContext` owns the task's company assignment; worker belongs to that company | event `TaskAssigned` |
| `updateStatus(taskId, status, photoIds?)` | caller is the assigned worker or the company; DONE needs ≥ 1 photo | status changed; event `TaskCompleted` when DONE |
| `getMyTasks(workerId)` | caller is that worker | that worker's tasks, nearest deadline first |
| `getPhaseTaskSummary(phaseId)` | phase exists | `{total, done, open, overdue}` |
| `getPhaseTasks(phaseId)` | caller is a project member | the phase's tasks, each with an `overdue` flag computed from its deadline |

**Required services:**
- `ProjectsFacade.assertProjectRole` for project access and role authorization.
- subscribes to `CorrectionRequested` and attempts to create a CORRECTION task with the owner's comment; handler failures are logged by `EventBus` and are not retried
- subscribes to `PhaseApproved` and records that the phase is closed for new tasks; handler failures are logged by `EventBus` and are not retried
- the shared upload service (photos)
- `EventBus.publish`

**Own design pattern:** **Factory**. `TaskFactory.createNormalTask(...)` and
`TaskFactory.createCorrectionTask(event)`. A correction task gets its type, the owner's comment and
a default deadline.

**Screens:**
- Task board per phase (company)
- "My tasks" (worker, phone-first)
- Task detail with photo upload
- Overdue tasks highlighted on the board

**Quality scenarios:**
- **Usability (H, M):** A worker on site, on a mobile connection, marks a task done with a photo in
  under 30 seconds. Photos are shrunk in the browser to under 1 MB before upload.
- **Security (H, L):** A worker sees only the tasks assigned to them, in projects they belong to.
- **Reliability (M, L):** The overdue flag is never out of date. It is computed from the deadline
  every time tasks are read, so a task shows as overdue the moment its deadline passes.

---

## How the modules talk

```mermaid
flowchart LR
    D["D · Projects & Membership"]
    A["A · Phases & Approval"]
    B["B · Budget & Expenses"]
    C["C · Tasks & Deadlines"]
    E(("EventBus (shared)"))
    N["Notifications (shared)"]

    A -- "getPhaseCostSummary()" --> B
    A -- "getPhaseTaskSummary()" --> C
    A -- "assertProjectRole()" --> D
    B -- "assertProjectRole()" --> D
    C -- "assertProjectRole()" --> D
    D -- "ProjectInvitationCreated / ProjectMemberAdded" --> E
    A -- "PhaseSubmitted / PhaseApproved / CorrectionRequested" --> E
    B -- "ExpenseRecorded / BudgetThresholdReached / ExpenseDisputed" --> E
    C -- "TaskAssigned / TaskCompleted" --> E
    E -- "PhaseApproved → close phase budget" --> B
    E -- "CorrectionRequested → create correction task · PhaseApproved → close phase for new tasks" --> C
    E -- "subscribed events → notify recipients" --> N
```

**The rule:** modules call another module only through its facade. Phases calls Budget and Tasks for
summaries; all domain modules call Projects for membership and role checks. Budget and Tasks learn
about phase changes only through events. Projects never calls another domain module, so dependencies
stay explicit and avoid cycles.

**Event catalog** (the shared contract; agree on it before coding):

| Event | Published by | Data | Who listens → what happens |
|---|---|---|---|
| `ProjectInvitationCreated` | D | projectId, invitationId, inviteeId, role | Notifications tell the invitee |
| `ProjectMemberAdded` | D | projectId, ownerId, userId, role | Notifications tell the owner that the invitation was accepted |
| `ProjectMemberRemoved` | D | projectId, memberId, userId, role | C unassigns removed workers' tasks while retaining the company assignment; no notification handler is registered |
| `ProjectWorkerCompanyChanged` | D | projectId, workerId, fromCompanyMemberId (nullable), toCompanyMemberId | C unassigns the worker from tasks owned by the former company; no notification handler is registered |
| `PhaseSubmitted` | A | phaseId, projectId | Notifications → tell the owner |
| `PhaseApproved` | A | phaseId, projectId, ownerId | B attempts to close the phase budget · C attempts to close the phase for new tasks · Notifications → tell the company; failures are logged and not retried |
| `CorrectionRequested` | A | phaseId, projectId, comment | C attempts to create a correction task · Notifications → tell the company; a failed handler is logged and not retried |
| `ExpenseRecorded` | B | expenseId, phaseId, amountCents | Notifications → tell the owner |
| `ExpenseDisputed` | B | expenseId, reason | Notifications → tell the company |
| `BudgetThresholdReached` | B | phaseId, percent (80 or 100) | Notifications → warn the owner and company |
| `TaskAssigned` | C | taskId, workerId | Notifications → tell the worker |
| `TaskCompleted` | C | taskId, phaseId | Notifications → tell the owner and company |

A `TaskOverdue` event (sent by an hourly job) is on the cut list. Overdue is shown as a flag instead.

## The main cross-module flow (use it as the SAD dynamic model)

```mermaid
sequenceDiagram
    actor Company
    actor Owner
    participant D as Projects (D)
    participant A as Phases (A)
    participant C as Tasks (C)
    participant B as Budget (B)
    participant Bus as EventBus
    participant N as Notifications (shared)

    Owner->>D: createProject(...)
    D-->>Owner: projectId
    Owner->>D: inviteMember(ownerId, projectId, email, role)
    D->>Bus: publish(ProjectInvitationCreated)
    Bus->>N: notify invitee
    Company->>D: acceptInvitation(companyId, invitationId)
    D->>Bus: publish(ProjectMemberAdded)
    Bus->>N: notify owner
    Company->>A: submitForApproval(companyId, phaseId)
    A->>D: assertProjectRole(projectId, companyId, COMPANY)
    D-->>A: authorized
    A->>C: getPhaseTaskSummary(phaseId)
    C-->>A: {total, done, open: 0, overdue}
    A->>Bus: publish(PhaseSubmitted)
    Owner->>A: getPhaseDetail(ownerId, phaseId)
    A->>D: assertProjectRole(projectId, ownerId, OWNER)
    D-->>A: authorized
    A->>B: getPhaseCostSummary(phaseId)
    B-->>A: {planned, spent, remaining, status}
    A-->>Owner: photos, reports, tasks, costs
    Owner->>A: requestCorrection(ownerId, phaseId, comment)
    A->>Bus: publish(CorrectionRequested)
    Bus->>C: onCorrectionRequested(event)
    C->>C: TaskFactory.createCorrectionTask(event)
```

All four modules interact in this one diagram. The course asks for at least 2.
