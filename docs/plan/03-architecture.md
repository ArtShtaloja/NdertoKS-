# Architecture and Tech Stack

## Style: layered + event-driven

The course accepts a combination of styles, and NdërtoKS uses two:
- **Layered** is the main structure. Controllers delegate business work to services/facades, which use repositories and shared adapters. The current route composition also constructs shared `NotificationRepository` and `LocalFileStorage` adapters directly in presentation route files; this is an implementation exception to the strict layer rule.
- **Event-driven** is how modules react to each other. They publish and subscribe to events on a
  shared EventBus. In this style, the group shares the event catalog (`01-modules.md`) and the
  delivery mechanism (the EventBus).

Inside the business layer, modules talk in two ways:
- **directly**, only through another module's facade
- **indirectly**, through events on the EventBus

**Where each module sits:**
- **In the layers:** each module is a vertical slice through all 3 layers.
- **In the events:** Projects publishes membership events; Phases publishes phase events; Budget and Tasks publish and subscribe.

**Why this fits NdërtoKS:**
- It is a web app with a clear UI / rules / database split.
- Each of the four students owns one vertical slice through all layers.
- Events let Budget and Tasks react to phase changes without calling Phases. Phases, Budget and
  Tasks use `ProjectsFacade` for membership and role checks; Projects has no dependency on them.
- Business rules (phase transitions, budget math) can be tested without the UI.
- Storage can change (local disk → cloud) without touching business code.

| Layer | Contains | May call |
|---|---|---|
| **Presentation** | React pages and components (client); Express routes, controllers, request validation (server) | Business |
| **Business** | Facades, services, domain classes, state classes, strategies, factories, event handlers | Data (and other modules' facades) |
| **Data** | Repositories (SQL through `mysql2`), `LocalFileStorage` | Database / disk |

**Import rules:**
- Controllers import business interfaces/services. Current route composition files may import shared data adapters (`NotificationRepository`, `LocalFileStorage`) to wire uploads and notifications; module business code does not import another module's data classes.
- `business/<module>` imports from `data/<module>`, `business/shared`, and other modules'
  **facades** only. It never imports another module's services or repositories.

You can enforce this with the ESLint plugin `eslint-plugin-boundaries`.

## Package tree

It has the same shape as the professor's example in rule 3.4. Each student has their module in
every layer.

```
ndertoks/
├── frontend/                       # React + Vite + TypeScript (presentation)
│   └── src/
│       ├── modules/
│       │   ├── projects/           # D: pages + components
│       │   ├── phases/             # A: pages + components
│       │   ├── budget/             # B
│       │   ├── tasks/              # C
│       │   └── calendar/           # B: phase dates, task deadlines, expenses + browser-only events
│       ├── shared/                 # layout, auth context, API client, common UI
│       └── locales/
│           ├── sq/                 # common.json, projects.json, phases.json, budget.json, tasks.json, calendar.json
│           └── en/                 # same files in English
├── backend/                        # Node.js + Express + TypeScript
│   └── src/
│       ├── presentation/
│       │   ├── projects/           # D: ProjectController, routes, request DTOs
│       │   ├── phases/             # A: PhaseController, routes, request DTOs
│       │   ├── budget/             # B: ExpenseController, BudgetController
│       │   ├── tasks/              # C: TaskController
│       │   └── dashboard/          # C: project dashboard controller
│       │   └── shared/             # auth, documents, notifications routes
│       ├── business/
│       │   ├── projects/           # D: ProjectsFacade, ProjectService, invitation states
│       │   ├── phases/             # A: PhasesFacade, PhaseService, PhaseState + subclasses
│       │   ├── budget/             # B: BudgetFacade, BudgetService, BudgetAlertStrategy + subclasses, event handler
│       │   ├── tasks/              # C: TasksFacade, TaskService, TaskFactory, event handlers
│       │   └── dashboard/          # C: dashboard aggregation
│       │   └── shared/             # EventBus, event types, NotificationService, AuthService, FileStorage interface
│       └── data/
│           ├── projects/           # D: ProjectRepository, ProjectMemberRepository, InvitationRepository
│           ├── phases/             # A: PhaseRepository, ProgressReportRepository, PhaseReviewRepository
│           ├── budget/             # B: ExpenseRepository, BudgetRepository
│           ├── tasks/              # C: TaskRepository
│           └── shared/             # Database (mysql2 pool, singleton), UserRepository, LocalFileStorage
├── database/
│   ├── migrations/                 # one SQL script per change, run in filename order (see database/README.md)
│   └── seed/                       # demo data
├── docs/
│   ├── 1-conceptual-model/         # Modeli konceptual
│   ├── 2-sad/                      # SAD
│   ├── 3-ddd/                      # DDD
│   └── plan/                       # this plan
├── AGENTS.md, CLAUDE.md, .cursor/  # rules for the AI tools
└── README.md                       # must contain the responsibility table
```

This tree is the "package list" of the DDD and the "static model" of the SAD. Keep the same names in
the docs, the code and the README.

## Tech stack

| Part | Choice | Why |
|---|---|---|
| Language | **TypeScript** on both client and server | Classes, interfaces and access modifiers, which the OOP rule and the interface specs need |
| Frontend | React + Vite, React Router, MUI (or another component library) | Fast forms and tables; responsive for workers' phones |
| Backend | Node.js + Express | Small and explicit. You write the layers and patterns yourselves, so they are visible in your code. A framework like NestJS would supply them for you. |
| Database | MySQL (MariaDB) via XAMPP, `mysql2` driver, SQL scripts in `database/` | One script per change in Git keeps all four databases identical; SQL in the repository classes keeps the data layer visible |
| Money | integer **euro cents** | No floating-point rounding errors |
| Uploads | multer → local `uploads/` folder, behind a `FileStorage` interface | No cloud account needed for the demo |
| Auth | JWT + bcryptjs | Standard and small; bcryptjs needs no build tools on Windows |
| Translations | react-i18next | `sq` + `en`; one file per module avoids merge conflicts |
| Tests (optional) | Vitest | Phase transitions and budget math are easy to unit-test |

## Approved libraries

The AI tools may install only these, with npm. Anything else needs the team's OK first.

| Where | Libraries |
|---|---|
| `backend/` | `express`, `mysql2`, `jsonwebtoken`, `bcryptjs`, `multer`, `cors`, `dotenv`, `zod` (request validation) |
| `backend/` (dev) | `typescript`, `tsx`, `vitest`, `@types/*` for the libraries above |
| `frontend/` | `react`, `react-dom`, `react-router-dom`, `@mui/material`, `@emotion/react`, `@emotion/styled`, `i18next`, `react-i18next`, `browser-image-compression` |
| `frontend/` (dev) | `vite`, `@vitejs/plugin-react`, `typescript` |

## Design patterns

The course needs at least 2, visible in both the design and the code. This plan has 6, so each
person can defend at least one in their own module:

| Pattern | Where | Owner |
|---|---|---|
| **Facade** | `ProjectsFacade`, `PhasesFacade`, `BudgetFacade`, `TasksFacade`: the only classes other modules may call (like `Irrigator` in AquaLush) | each, for their module |
| **Observer** | `EventBus`: modules publish events, others subscribe | A (shared) |
| **Singleton** | `EventBus` and the `Database` connection pool exist once | A / B |
| **State** | Phase lifecycle: `NotStartedState`, `InProgressState`, `AwaitingApprovalState`, … | A |
| **Strategy** | `BudgetAlertStrategy` → `PercentageAlertStrategy` | B |
| **Factory** | `TaskFactory` → normal task / correction task | C |

The two to present as the team's "required" patterns are **Facade** and **Observer**. They appear in
all 4 modules.
