# Person A: Fazat & Aprovimi (Phases & Approval)

**Your module:** `phases` · **Your pattern:** State · **Shared work:** backend skeleton, EventBus,
projects + invites · **You review PRs from:** B

Each task names the file to commit and when it counts as done. Draw diagrams as Mermaid blocks inside
the Markdown (GitHub shows them as pictures). Export a PNG with mermaid.live only if you need one for a
PDF.

## Mon 7 Dec: Setup
- [ ] Whoever created the repo pushes these starter files and invites the other two.
- [ ] Accept the invite, clone, and set your Git name and email (`CONTRIBUTING.md` §1).
- [ ] Add your row (name, GitHub username, module) to the table in `README.md` and open a PR.
      Pull `main` right before you edit. Merge the day-1 PRs one at a time (A, then B, then C),
      because the rows sit next to each other.
      **Done when:** merged into `main`, with your account shown as the author.
- [ ] Create `ME.local.md` in the repo root (it is gitignored) with:
      `I am Person A (Fazat & Aprovimi, module phases). GitHub: <username>.`
- [ ] AI check: ask your AI "Which module do I own, and which folders may you edit?"
      It must answer from `AGENTS.md`.
- [ ] Install XAMPP (the same version as the others) and create the `ndertoks` database. Add your
      row to the version table in `database/README.md`. Same rule: pull first, merge one at a time.

## Tue 8 Dec: Conceptual model
- [ ] Team meeting (1–2 h): fix the scope line (`00-overview.md` → "Scope") and the 10 classes.
- [ ] Draw the diagram in `docs/1-conceptual-model/README.md` → "Diagram klase UML", starting from
      the draft in `02-shared-work-and-documents.md`.
      **Done when:** 10 classes with attributes, multiplicity on every line, the Project–Phase
      composition and the Document inheritance are all there.
- [ ] Write the opening paragraph of "Përshkrimi me tekst" and the descriptions of **Project, Phase,
      ProgressReport, PhaseReview**, in Albanian.
- [ ] Email the professor:
    1. Is React + Node with TypeScript OK for the OOP rule?
    2. May the shared skeleton start before the DDD is done?

## Wed 9 Dec: SAD part 1 (`docs/2-sad/SAD.md`)
- [ ] §2 Architectural style: layered + event-driven, why it fits, and where each module sits.
- [ ] §3.1 Static model: the package diagram (the tree from `03-architecture.md`).
- [ ] §4.1 Decomposition (De): the 3 modules and the shared parts.
- [ ] §4.2 Module A: **R** (responsibilities) and **I** (the `PhasesFacade` table: Syntax / Pre / Post).
      **Done when:** B and C have agreed your interface, and you have agreed theirs.

## Thu 10 Dec: SAD done
- [ ] §4.2 Module A: **S** (states), **C** (collaborations), **P** (properties), **T** (the state
      diagram), **R** (uses and dependencies).
- [ ] §5.2: your 3 scenarios (usability, security, modifiability), each rated (importance, difficulty).
- [ ] Review B's SAD PR.

## Fri 11 Dec: DDD part 1 (`docs/3-ddd/DDD.md`)
- [ ] §1.1 class diagram for Module A, covering:
    - presentation: `PhaseController`
    - business: `PhasesFacade`, `PhaseService`, `PhaseState` + `NotStartedState`, `InProgressState`,
      `AwaitingApprovalState`, `CorrectionRequestedState`, `ApprovedState`
    - data: `PhaseRepository`, `ProgressReportRepository`, `PhaseReviewRepository`
- [ ] §1.1 mid-level DeSCRIPTR for Module A.
- [ ] §2.1 package list for the whole system.
      **Done when:** it matches `03-architecture.md` exactly.

## Sat 12 Dec: DDD done
- [ ] §2.2 op-specs for `PhaseService`, with pre/post for at least `submitForApproval`,
      `approvePhase` and `requestCorrection`.
- [ ] §4 Design patterns: §4.1 your paragraph on `PhasesFacade`, §4.2 Observer + Singleton
      (`EventBus`), §4.3 State.
- [ ] §6 Glossary: Albanian and English terms.

## Sun 13 Dec: Shared skeleton (hand-off order: `04-schedule.md`)
- [ ] **Morning, first thing:** `backend/`: Express + TypeScript, with the folders
      `src/{presentation,business,data}/{phases,budget,tasks,shared}`, an error handler, config read
      from `.env`, and `.env.example`. Push it to `main` early, because B and C build on it.
      **Done when:** `npm run dev` answers `GET /api/health`.
- [ ] Install the whole approved `backend/` library list (`03-architecture.md`) in one go, so nobody
      else needs to edit `backend/package.json`.
- [ ] Wire all three modules once (`AGENTS.md` §4):
    - an empty `backend/src/presentation/<module>/routes.ts` for each module, mounted in `app.ts`
    - an empty `backend/src/business/<module>/index.ts` with `registerEventHandlers(bus)`, called at
      startup
- [ ] `backend/src/business/shared/EventBus.ts` (Singleton + Observer), plus one type per event in the
      catalog (`01-modules.md`).
- [ ] `backend/src/business/phases/IPhasesFacade.ts`: your facade interface, typed from SAD §4.2 "I".
- [ ] **Evening, after B's schema and C's auth guard:** the projects + invites API:
    - create a project
    - add a member by email with a role
    - list my projects
    - check that the caller belongs to the project

## Mon 14 Dec: Data + business
- [ ] **By noon:** `database/migrations/<time>_phases_create_tables.sql` for `phases`,
      `progress_reports` and `phase_reviews`, merged to `main`. B's `expenses` and C's `tasks` have
      foreign keys to `phases`, so yours goes first. Rules: `database/README.md`.
- [ ] The 3 repositories in `backend/src/data/phases/`.
- [ ] `PhaseState` and the 5 state classes in `backend/src/business/phases/`.
- [ ] `PhaseService` and `PhasesFacade` (implements `IPhasesFacade`). Until B and C are ready, use
      **stubs** that implement their committed `IBudgetFacade` / `ITasksFacade` and return fixed
      values.

## Tue 15 Dec: API + first pages
- [ ] **First:** replace the stubs with the real `TasksFacade` and `BudgetFacade` (both are due Mon 14).
- [ ] `PhaseController` + routes: create, start, add report, submit, approve, request correction,
      phase detail, project overview.
- [ ] Pages in `frontend/src/modules/phases/`: phase list, phase detail, progress report form (with
      photos through B's upload).
- [ ] Projects page + invite form (shared).

## Wed 16 Dec: Integration (feature freeze tonight)
- [ ] The owner's Approve / Request correction buttons; the project overview page.
- [ ] Albanian + English text in `frontend/src/locales/{sq,en}/phases.json`.
- [ ] Run the demo story with B and C.
      **Done when:** all 6 steps work.

## Thu 17 Dec: Finish
- [ ] Fix the bugs in your module.
- [ ] Check DDD §1.1 and §2.2 against the code (class and method names).
- [ ] Update your README row with the real packages and classes.
- [ ] Write "How to run" in `README.md`.
- [ ] Evening rehearsal: present your module in 5 minutes (DeSCRIPTR, one op-spec, the State
      pattern, your commits).

## Fri 18 Dec: Submit
- [ ] Merge everything into `main` and tag `v1.0`.
- [ ] Submit the repo link on Moodle.
- [ ] Final rehearsal.
