# Shared Work and Document Deliverables

Everyone owns their module's parts of every document. Everything shared has one named owner, so
commits are split and the Git history shows equal work.

## Shared work (code)

| Shared piece | Owner | Notes |
|---|---|---|
| Backend skeleton: Express + TypeScript, the 3 layer folders, error handling, config (`.env`) | A | Sun 13 |
| `EventBus` (Observer + Singleton) and the event type definitions | A | Sun 13. Phases publishes the most events |
| Database: MySQL (XAMPP) connection class, migration runner, shared tables (`users`, `documents`, `notifications`), seed users | B | Sun 13. Create `users` first; after D's project tables land, create project-linked shared tables. Rules in `database/README.md` |
| Uploads: `FileStorage` interface + local-disk implementation, upload endpoint | B | Sun 13. Photos and invoices need it |
| Notifications: `NotificationService`, bell icon with unread count | B | Tue 15 – Wed 16. Each module writes its own event handlers |
| Demo seed data: one house with phases, expenses and tasks | B | Thu 17, with A, C and D |
| Auth: register / login (JWT + bcryptjs), identity middleware and client session | C | Sun 13. Project-scoped roles and authorization rules belong to D's `ProjectsFacade`; auth is shared |
| Frontend skeleton: React + Vite + TS, routing, layout, API client | C | Sun 13 |
| Translations: react-i18next, `sq` + `en`, one file per module | C | Sun 13 setup; each person adds their own strings |
| PDF export of the conceptual model, SAD and DDD (if Moodle needs it) | C | Thu 17 |
| Cross-module project-role integration and demo membership fixtures | D | Wed 16 – Thu 17; coordinate `ProjectsFacade` checks with A, B and C |
| Final docs vs. code check, defense rehearsal | everyone | Thu 17 – Fri 18 |

The shared work is about one working day per person. The starter files (README, `.gitignore`, PR
template, these plans) are already written and get pushed on day 1.

## Conceptual model (Requirement 1)

Done together in one meeting, then each person commits their own classes and the text describing
them. A merges the diagram.

The course limits: 8–10 classes with attributes, associations with multiplicity, at least one
aggregation or inheritance, and every module visible. This draft has 10 classes and both an
aggregation and an inheritance:

```mermaid
classDiagram
    class User {
        name
        email
        phone
    }
    class Project {
        name
        address
        municipality
        startDate
        plannedEndDate
    }
    class Phase {
        name
        order
        status
        plannedStart
        plannedEnd
        plannedBudget
    }
    class ProgressReport {
        date
        description
    }
    class PhaseReview {
        decision : APPROVED | CORRECTION
        comment
        date
    }
    class Task {
        title
        description
        deadline
        status
        type : NORMAL | CORRECTION
    }
    class Expense {
        amount
        category
        date
        description
        status
    }
    class Document {
        <<abstract>>
        fileName
        uploadedAt
        category
    }
    class Photo {
        caption
        takenAt
    }
    class Invoice {
        invoiceNumber
        supplier
        total
    }

    User "1" -- "*" Project : owns
    User "*" -- "*" Project : membership (role, status, invitedAt, joinedAt)
    Project "1" *-- "1..*" Phase : consists of
    Phase "1" -- "*" ProgressReport : has
    Phase "1" -- "*" PhaseReview : reviewed in
    User "1" -- "*" PhaseReview : decides
    Phase "1" -- "*" Task : split into
    User "0..1" -- "*" Task : assigned to
    Phase "1" -- "*" Expense : costs
    Expense "1" -- "0..1" Invoice : proved by
    ProgressReport "1" -- "*" Photo : shows
    Task "1" -- "*" Photo : proved by
    Project "1" -- "*" Document : stores
    Document <|-- Photo
    Document <|-- Invoice
```

Which module each class belongs to:
- **D:** Project and the project's member/invitation lifecycle
- **A:** Phase, ProgressReport, PhaseReview
- **B:** Expense, Invoice, `Phase.plannedBudget`
- **C:** Task, Photo
- **Shared:** User, Document

Contracts and plans are Documents with `category = CONTRACT / PLAN`, so they need no extra class.
The conceptual model remains at 10 classes: project membership and invitations are attributes of the
User–Project association, not additional classes. Module D owns these rules and the Project lifecycle.
The four roles belong to a user's membership in a specific project, not to the global User account;
the project owner is assigned OWNER when creating the project.

## SAD (Requirement 2)

| SAD part | Who |
|---|---|
| Product overview: vision, stakeholders, target market (diaspora owners, construction companies in Kosovo) | B |
| Architectural style: layered + event-driven, why they fit, where each module sits in each | A |
| Static model: package diagram (see `03-architecture.md`) | A |
| Dynamic model: sequence diagram of submit → correction (see `01-modules.md`) | C |
| DeSCRIPTR: decomposition (De) into the 4 modules | A |
| Module D: Projects & Membership, including its interface, states and properties | D |
| DeSCRIPTR per module: States, Collaborations, Responsibilities, Interface (pre/post), Properties, Transitions, Relationships | **each for their own module** |
| Utility tree: at least 2 scenarios per person, rated (importance, difficulty) H/M/L | each writes their own scenarios; B assembles the tree |
| One scenario described in detail | C |
| Mapping between models: table + text | B |
| Rationale: problem, constraints, alternatives considered, why this design | C |

**Draft utility tree** (the full scenario text is in `01-modules.md`):

```
Utility
├── Usability
│   ├── Owner approves a phase from a phone in < 2 min (H, M) ............. A
│   └── Worker finishes a task with a photo in < 30 s (H, M) .............. C
├── Security
│   ├── Only the owner can approve / request a correction (H, L) ......... A
│   ├── Invoices visible only to owner and company (H, M) ................. B
│   └── Workers see only their own tasks (H, L) ........................... C
├── Correctness
│   └── Spent always equals the sum of expenses (H, L) .................... B
├── Performance
│   └── Budget overview < 2 s with 1,000 expenses (M, M) .................. B
├── Modifiability
│   ├── Add an architect sign-off step in 2 days (M, M) ................... A
│   └── Change the budget warning rule without touching expenses (M, L) .. B
└── Reliability
    └── Overdue flag is never out of date (M, L) .......................... C
```

Add Person D's scenarios to the utility tree: **Usability** — the owner invites an existing member
and assigns a role in under one minute (M, L); **Security** — a removed member loses access on their
next request (H, M).

## DDD (Requirement 3)

| DDD part | Who |
|---|---|
| Mid-level: class diagram + DeSCRIPTR | **each for their own module** |
| Low-level: op-specs with pre/post for at least one class | **each**: A `PhaseService`, B `BudgetService`, C `TaskService`, D `ProjectService` |
| Low-level: package list for the whole system, including `projects` | A |
| Mapping: conceptual model → classes, SAD modules → packages | B |
| Detailed design rationale | C |
| Glossary (Albanian / English terms) | A |

## Format tips from the AquaLush example

- **Each module section in the SAD** follows the same order as AquaLush: structure diagram →
  responsibilities table → interface specs (services provided) → services required → usage guide →
  design rationale.
- **Interface specs** are tables with three rows per operation: *Syntax / Pre / Post*.
- **Scenarios** are one paragraph each, with a measurable result ("within one minute", "in two days").
- **Ratings:** AquaLush gives one H/M/L per scenario. Your course wants two: **(importance, difficulty)**.
- **Mapping between models** uses a "uses" table (row module uses column classes), plus a table of
  runtime components → modules.
- **Diagrams are Mermaid blocks inside the Markdown files.** GitHub shows them as pictures, and as
  text they appear in the Git history under each author's name. Export a PNG (mermaid.live) only for
  a PDF version.
