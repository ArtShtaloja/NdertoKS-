# Person B: Buxheti & Shpenzimet (Budget & Expenses)

**Your module:** `budget` · **Your pattern:** Strategy · **Shared work:** database (MySQL scripts +
runner), file uploads, notifications, demo seed data · **You review PRs from:** C

Each task names the file to commit and when it counts as done. Draw diagrams as Mermaid blocks inside
the Markdown (GitHub shows them as pictures). Export a PNG with mermaid.live only if you need one for a
PDF.

## Mon 7 Dec: Setup
- [ ] Accept the GitHub invite, clone, and set your Git name and email (`CONTRIBUTING.md` §1).
- [ ] Add your row (name, GitHub username, module) to the table in `README.md` and open a PR.
      Pull `main` right before you edit. Merge the day-1 PRs one at a time (A, B, C and D),
      because the rows sit next to each other.
      **Done when:** merged into `main`, with your account shown as the author.
- [ ] Create `ME.local.md` in the repo root (it is gitignored) with:
      `I am Person B (Buxheti & Shpenzimet, module budget). GitHub: <username>.`
- [ ] AI check: ask your AI "Which module do I own, and which folders may you edit?"
      It must answer from `AGENTS.md`.
- [ ] Install XAMPP (the same version as the others) and create the `ndertoks` database. Add your
      row to the version table in `database/README.md`. Same rule: pull first, merge one at a time.

## Tue 8 Dec: Conceptual model
- [ ] Team meeting (1–2 h): fix the scope line and the 10 classes.
- [ ] In `docs/1-conceptual-model/README.md`, describe **Expense, Invoice, Document**: attributes,
      what each one means, and its associations.
- [ ] Check that A's diagram shows your classes and multiplicities correctly.

## Wed 9 Dec: SAD part 1 (`docs/2-sad/SAD.md`)
- [ ] §1 Product overview:
    - vision
    - stakeholders: owner, company, architect, workers, municipality
    - target market: the Kosovo diaspora building at home, and small construction companies
- [ ] §4.4 Module B: **R** (responsibilities) and **I** (the `BudgetFacade` table: Syntax / Pre / Post).
      **Done when:** A has agreed `getPhaseCostSummary`.

## Thu 10 Dec: SAD done
- [ ] §4.4 Module B: **S** (expense states, budget OPEN/CLOSED), **C**, **P**, **T** (state diagram),
      **R**.
- [ ] §5.2: your 4 scenarios (correctness, security, performance, modifiability), each rated
      (importance, difficulty).
- [ ] §5.1: assemble the utility tree from everyone's scenarios.
- [ ] §6 Mapping between models: a "uses" table (rows use columns) plus a short text.
- [ ] Review C's SAD PR.

## Fri 11 Dec: DDD part 1 (`docs/3-ddd/DDD.md`)
- [ ] §1.3 class diagram for Module B, covering:
    - presentation: `ExpenseController`, `BudgetController`
    - business: `BudgetFacade`, `BudgetService`, `BudgetAlertStrategy`, `PercentageAlertStrategy`,
      `PhaseApprovedHandler`
    - data: `ExpenseRepository`, `BudgetRepository`
- [ ] §1.3 mid-level DeSCRIPTR for Module B.

## Sat 12 Dec: DDD done
- [ ] §2.2 op-specs for `BudgetService`, with pre/post for at least `recordExpense`,
      `getPhaseCostSummary` and `closePhaseBudget`.
- [ ] §4 Design patterns: §4.1 your paragraph on `BudgetFacade`, §4.7 Strategy.
- [ ] §3 Mapping:
    - §3.1 conceptual model → classes
    - §3.2 SAD modules → packages

## Sun 13 Dec: Shared skeleton (hand-off order: `04-schedule.md`)
- [ ] **As soon as A's `backend/` skeleton is on `main`:** the database layer, following
      `database/README.md`:
    - `backend/src/data/shared/Database.ts`: a `mysql2` connection pool (Singleton)
    - the runner: `npm run db:migrate`, `db:seed`, `db:reset`. It creates `schema_migrations` itself.
    - a first shared migration for `users` (with `password_hash`); after D creates the project tables,
      add shared `documents` and `notifications` in a later migration
- [ ] Seed command: four user accounts for the demo and hash passwords with **bcryptjs**, the same
      library C's login uses. After D's project tables exist, add the demo project's role memberships.
      **Done when (early afternoon):** C can log in against your seed users; D can create project tables.
- [ ] `backend/src/business/budget/IBudgetFacade.ts`: your facade interface, typed from SAD §4.4 "I".
      A's stubs implement it, so commit it early.
- [ ] `FileStorage` interface + `LocalFileStorage` (multer → `uploads/`), plus an upload endpoint
      that stores a `Document` row.
      **Done when:** A and C can upload a photo and get its id back.

## Mon 14 Dec: Data + business
- [ ] After A's phases script is on `main` (by noon): write
      `database/migrations/<time>_budget_create_tables.sql` for `phase_budgets` and `expenses` (an
      invoice is a row in `documents`).
- [ ] Run A's and C's new scripts on your laptop too. As the database owner, flag any that break.
- [ ] `ExpenseRepository` and `BudgetRepository` in `backend/src/data/budget/`.
- [ ] `BudgetAlertStrategy` + `PercentageAlertStrategy` (80% / 100%).
- [ ] `BudgetService` + `BudgetFacade`. Store amounts as **integer euro cents**.
- [ ] `PhaseApprovedHandler`: on `PhaseApproved`, close that phase's budget.

## Tue 15 Dec: API + first pages
- [ ] Controllers + routes: set budget, record expense, list expenses, cost summary.
- [ ] Pages in `frontend/src/modules/budget/`:
    - budget table (planned / spent / remaining per phase)
    - expense list
    - add expense, with an invoice upload
- [ ] `NotificationService` (shared): subscribes to events and creates notifications for the right
      people.

## Wed 16 Dec: Integration (feature freeze tonight)
- [ ] Owner's Confirm / Dispute buttons on an expense.
- [ ] The 80% / 100% warnings become notifications.
- [ ] The notification bell in the header, with an unread count (shared).
- [ ] Albanian + English text in `frontend/src/locales/{sq,en}/budget.json`.
- [ ] Run the demo story with A and C.

## Thu 17 Dec: Finish
- [ ] Demo seed data:
    - one house, 3–4 phases with budgets
    - expenses with invoices
    - tasks with photos, coordinated with A and C
- [ ] Fix the bugs in your module.
- [ ] Check DDD §1.3 and §2.2 against the code.
- [ ] Update your README row with the real packages and classes.
- [ ] Evening rehearsal: present your module in 5 minutes (DeSCRIPTR, one op-spec, the Strategy
      pattern, your commits).

## Fri 18 Dec: Submit
- [ ] Check the submission with A.
- [ ] Final rehearsal.
