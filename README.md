# NdërtoKS

A web platform for people in the diaspora to follow and manage the building of their house in
Kosovo from abroad. It covers project membership, phases, progress photos, approvals, budgets,
expenses and invoices, and tasks with deadlines, all in one place.

Course project: Dizajni i Sistemit të Softuerit, Kolegji UBT, 2026 · Deadline: 18 December 2026

## Tabela e përgjegjësive / Responsibilities

Each member fills in their own row and commits it from their own account.

| Anëtari (Member) | GitHub | Moduli (Module) | Paketat (Packages) | Klasat (Classes) |
|---|---|---|---|---|
| Gresa Elshani | [Gressa54](https://github.com/Gressa54) | Projekti & Anëtarësia (`projects`) | `backend/src/presentation/projects`, `backend/src/business/projects`, `backend/src/data/projects`, `frontend/src/modules/projects` | `ProjectController`, `IProjectsFacade`, `ProjectsFacade`, `ProjectService`, `Project`, `ProjectMember`, `Invitation`, `ProjectRepository`, `ProjectMemberRepository`, `InvitationRepository` |
| Art Shtaloja | [ArtShtaloja](https://github.com/ArtShtaloja) | Fazat & Aprovimi (`phases`) | `backend/src/presentation/phases`, `backend/src/business/phases`, `backend/src/data/phases`, `frontend/src/modules/phases` | `PhaseController`, `IPhasesFacade`, `PhasesFacade`, `PhaseService`, `Phase`, `PhaseState` (`NotStartedState`, `InProgressState`, `AwaitingApprovalState`, `CorrectionRequestedState`, `ApprovedState`), `PhaseStatus`, `ReviewDecision`, `ProgressReport`, `PhaseReview`, `PhaseDetail`, `ProjectOverview`, `InvalidTransitionError`, `PhaseRepository`, `ProgressReportRepository`, `PhaseReviewRepository`, `PhaseRecord`, `ProgressReportRecord`, `PhaseReviewRecord`; pages `ProjectPhasesPage`, `PhaseDetailPage`, `ProgressReportForm`, `ReportPhotos`, `OwnerDecisionPanel`, `PhaseStatusChip`, `ProjectPicker` |
| Jon Aliu | [jjn-a](https://github.com/jjn-a) | Buxheti & Shpenzimet (`budget`) | `backend/src/presentation/budget`, `backend/src/business/budget`, `backend/src/data/budget`, `backend/src/presentation/shared`, `backend/src/business/shared`, `backend/src/data/shared`, `frontend/src/modules/budget`, `frontend/src/shared/components` | `BudgetController`, `ExpenseController`, `IBudgetFacade`, `BudgetFacade`, `BudgetService`, `BudgetAlertStrategy`, `PercentageAlertStrategy`, `PhaseApprovedHandler`, `PhaseBudget`, `Expense`, `PhaseCostSummary`, `ProjectBudgetSummary`, `BudgetRepository`, `ExpenseRepository`, `PhaseBudgetRecord`, `ExpenseRecord`, `BudgetPage`, `NotificationService`, `NotificationRepository`, `NotificationBell`, `FileStorage`, `LocalFileStorage`, `DocumentRepository`, `DocumentController` |
| Arlind Shala | [arliindshala](https://github.com/arliindshala) | Detyrat & Afatet (`tasks`) | `backend/src/presentation/tasks`, `backend/src/business/tasks`, `backend/src/data/tasks`, `frontend/src/modules/tasks` | `TaskController`, `ITasksFacade`, `TasksFacade`, `TaskService`, `TaskActorContext`, `TaskFactory`, `Task`, `CorrectionRequestedHandler`, `PhaseApprovedHandler`, `ProjectMemberRemovedHandler`, `ProjectWorkerCompanyChangedHandler`, `TaskFilePhotoVerifier`, `TaskRepository`, `TaskDashboardRepository`, `TaskRecord`, `TaskWorkspacePage` |

### Puna e përbashkët / Shared work

| Part | Module letter | Member |
|---|---|---|
| Backend skeleton, EventBus | A | Art Shtaloja |
| Database (MySQL via XAMPP, migration scripts), file uploads, notifications, demo data | B | |
| Frontend skeleton, login/authentication, translations (sq/en), export of the conceptual model, SAD and DDD to PDF if required for submission | C | |
| Cross-module project-role integration and demo membership fixtures | D | see `docs/plan/02-shared-work-and-documents.md` |
| Conceptual model, SAD and DDD shared sections | A, B, C, D | see `docs/plan/02-shared-work-and-documents.md` |

## Documents

| Document | File |
|---|---|
| Conceptual model (Modeli konceptual) | [`docs/1-conceptual-model/README.md`](docs/1-conceptual-model/README.md) |
| Software Architecture Document (SAD) | [`docs/2-sad/SAD.md`](docs/2-sad/SAD.md) |
| Detailed Design Document (DDD) | [`docs/3-ddd/DDD.md`](docs/3-ddd/DDD.md) |
| Team plan and schedule | [`docs/plan/`](docs/plan/00-overview.md) |

## Repository structure

```
frontend/   React + Vite + TypeScript (presentation)
backend/    Node.js + Express + TypeScript (presentation, business and data layers)
database/   MySQL migration scripts and seed data (see database/README.md)
docs/       Conceptual model, SAD, DDD, team plan
AGENTS.md   Rules for the AI tools the team uses (CLAUDE.md and .cursor/ point to it)
```

The full package tree is in [`docs/plan/03-architecture.md`](docs/plan/03-architecture.md).

## How to run

You need Node.js 22.12+, 24 or 26 (with npm) and XAMPP.

1. **Database (once).** Start **MySQL** in the XAMPP Control Panel. In phpMyAdmin → SQL, run:
   ```sql
   CREATE DATABASE ndertoks CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
2. **Backend.** Copy `backend/.env.example` to `backend/.env` and set `JWT_SECRET` to a long random
   text. The other values already match XAMPP. Then:
   ```bash
   cd backend
   npm install
   npm run db:migrate   # creates or updates every table
   npm run dev          # API on http://127.0.0.1:3100
   ```
3. **Frontend**, in a second terminal:
   ```bash
   cd frontend
   npm install
   npm run dev          # app on http://127.0.0.1:5173
   ```
4. Open http://127.0.0.1:5173, create an account and log in.

**After every `git pull`:** run `npm install` again if a `package.json` changed, and `npm run db:migrate`
in `backend/`.

**Checks:** `npm run typecheck` and `npm test` in `backend/`; `npm run build` in `frontend/`.

The frontend sends `/api` to port 3100 (`frontend/vite.config.ts`). If another program already uses
port 3100, stop it while NdërtoKS runs.

## How we work

See [`CONTRIBUTING.md`](CONTRIBUTING.md).
