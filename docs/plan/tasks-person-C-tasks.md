# Person C: Detyrat & Afatet (Tasks & Deadlines)

**Your module:** `tasks` · **Your pattern:** Factory · **Shared work:** frontend skeleton, login and
authentication, translations (sq/en), PDF export of the documents · **You review PRs from:** D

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
      `I am Person C (Detyrat & Afatet, module tasks). GitHub: <username>.`
- [ ] AI check: ask your AI "Which module do I own, and which folders may you edit?"
      It must answer from `AGENTS.md`.
- [ ] Install XAMPP (the same version as the others) and create the `ndertoks` database. Add your
      row to the version table in `database/README.md`. Same rule: pull first, merge one at a time.

## Tue 8 Dec: Conceptual model
- [ ] Team meeting (1–2 h): fix the scope line and the 10 classes.
- [ ] In `docs/1-conceptual-model/README.md`, describe **Task, Photo, User**: attributes, what each
      one means, and its associations.
- [ ] Check that A's diagram shows your classes and multiplicities correctly.

## Wed 9 Dec: SAD part 1 (`docs/2-sad/SAD.md`)
- [ ] §3.2 Dynamic model: the sequence diagram for "submit → correction". The draft is in
      `01-modules.md`. Polish it.
- [ ] §4.5 Module C: **R** (responsibilities) and **I** (the `TasksFacade` table: Syntax / Pre / Post).
      **Done when:** A has agreed `getPhaseTaskSummary`.

## Thu 10 Dec: SAD done
- [ ] §4.5 Module C: **S** (task states), **C**, **P**, **T** (state diagram), **R**.
- [ ] §5.2: your 3 scenarios (usability, security, reliability), each rated (importance, difficulty).
- [ ] §5.3: describe one scenario in detail. Pick "Owner approves a phase from a phone": stimulus,
      source, environment, response, measure.
- [ ] §7 Rationale: the problem, the constraints, the alternatives you rejected, and why you chose
      this design.
- [ ] Review A's SAD PR.

## Fri 11 Dec: DDD part 1 (`docs/3-ddd/DDD.md`)
- [ ] §1.4 class diagram for Module C, covering:
    - presentation: `TaskController`
    - business: `TasksFacade`, `TaskService`, `TaskFactory`, `CorrectionRequestedHandler`,
      `PhaseApprovedHandler`
    - data: `TaskRepository`
- [ ] §1.4 mid-level DeSCRIPTR for Module C.

## Sat 12 Dec: DDD done
- [ ] §2.2 op-specs for `TaskService`, with pre/post for at least `createTask`, `updateStatus` and
      `getPhaseTaskSummary`.
- [ ] §4 Design patterns: §4.1 your paragraph on `TasksFacade`, §4.8 Factory.
- [ ] §5 Detailed design rationale.

## Sun 13 Dec: Shared skeleton (hand-off order: `04-schedule.md`)
- [ ] **Morning (no dependency, start right away):** `frontend/`: Vite + React + TypeScript, React Router, a layout with menus per role, and an API
      client.
- [ ] Install the whole approved `frontend/` library list (`03-architecture.md`) in one go, so nobody
      else needs to edit `frontend/package.json`.
- [ ] Wire all four modules once (`AGENTS.md` §4): an empty
      `frontend/src/modules/<module>/routes.tsx` for each module, already included in the router and
      the menu.
- [ ] react-i18next with `sq` and `en`: `common.json` plus one empty file for each of the four modules, and a language
      switch in the header.
- [ ] `backend/src/business/tasks/ITasksFacade.ts`: your facade interface, typed from SAD §4.5 "I".
      A's stubs implement it, so commit it early.
- [ ] **Afternoon, once B's `User` table and seed users exist:** login and authentication.
    - register / login API (JWT; compare against `password_hash` with **bcryptjs**, the same
      library B's seed uses)
    - auth middleware and login guard on the server; project-role checks go through D's
      `ProjectsFacade.assertProjectRole` from each module
    - login page and auth context on the client

  **Done when:** you can log in as each of the 4 seed users.

## Mon 14 Dec: Data + business
- [ ] After A's phases script is on `main` (by noon): write
      `database/migrations/<time>_tasks_create_tables.sql` for `tasks` and `task_photos` (a photo is
      a row in `documents`). Rules: `database/README.md`.
- [ ] `TaskRepository` in `backend/src/data/tasks/`.
- [ ] `TaskFactory` with `createNormalTask` and `createCorrectionTask`.
- [ ] `TaskService` + `TasksFacade`. Overdue is computed from the deadline when tasks are read.
- [ ] Register `CorrectionRequestedHandler` to create a correction task and `PhaseApprovedHandler` to
      close the phase for new tasks. Both are in-process handlers; `EventBus` logs handler failures
      and does not retry them, so the originating phase request can still succeed if a handler fails.

## Tue 15 Dec: API + first pages
- [ ] `TaskController` + routes: create, assign, update status, my tasks, phase summary.
- [ ] Pages in `frontend/src/modules/tasks/`:
    - task board per phase
    - "My tasks" for workers, built for phones first
    - task detail with photo upload (shrink the photo to under 1 MB in the browser)

## Wed 16 Dec: Integration (feature freeze tonight)
- [ ] Correction tasks are marked clearly on the board. Overdue tasks are highlighted.
- [ ] Check the worker screens on a real phone.
- [ ] Albanian + English text in `frontend/src/locales/{sq,en}/tasks.json`.
- [ ] Run the demo story with A and B.

## Thu 17 Dec: Finish
- [ ] Fix the bugs in your module.
- [ ] Check DDD §1.4 and §2.2 against the code.
- [ ] Update your README row with the real packages and classes.
- [ ] If Moodle needs PDFs, export the conceptual model, SAD and DDD.
- [ ] Evening rehearsal: present your module in 5 minutes (DeSCRIPTR, one op-spec, the Factory
      pattern, your commits).

## Fri 18 Dec: Submit
- [ ] Check the submission with A.
- [ ] Final rehearsal.
