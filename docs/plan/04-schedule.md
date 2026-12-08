# Schedule: Mon 7 Dec → Fri 18 Dec 2026

**Deadline:** Friday 18 December 2026. That is 12 days, weekend included.

This plan assumes the strict reading of rule 2.1: **no code until the DDD is done**.
- **Documents:** Tue 8 → Sat 12 (5 days)
- **Code:** Sun 13 → Thu 17 (5 days)
- **Fri 18:** submission only

**If the professor says the shared skeleton may start early**, do the Sun 13 skeleton tasks in the
afternoons of Thu 10 – Sat 12. Sun 13 then becomes a spare module day: use it as a buffer, or build
one item from the cut list.

**Each day, everyone pushes at least one commit and opens or reviews a pull request.** The day's
output for each person is listed below with its file path. Your own detailed list is in
`tasks-person-A-phases.md`, `tasks-person-B-budget.md`, `tasks-person-C-tasks.md` or `tasks-person-D-projects.md`.

## Day by day

| Day | Goal | Person A · Phases | Person B · Budget | Person C · Tasks | Person D · Projects |
|---|---|---|---|---|---|
| **Mon 7** | Setup | Push starter; all add README row, `ME.local.md`, AI check, XAMPP/version row | same | same | same |
| **Tue 8** | Conceptual model + scope | Phase, ProgressReport, PhaseReview; ask professor about four modules | Expense, Invoice, Document | Task, Photo, User | Project and User–Project membership relationship; confirm four-module interpretation |
| **Wed 9** | SAD part 1 | §2 style, §3.1 package diagram, §4.1 decomposition, §4.3 R + I | §1 product overview, §4.4 R + I | §3.2 sequence diagram, §4.5 R + I | §4.2 Project & Membership R + I; agree facade contract |
| **Thu 10** | SAD done | §4.3 states/collaborations/properties/transitions; own scenarios | §4.4 states/scenarios; assemble utility tree; §6 mapping | §4.5 states/scenarios; §5.3 detailed scenario; §7 rationale | §4.2 states/scenarios; define authorization and invitation events |
| **Fri 11** | DDD part 1 | §1.2 class diagram + DeSCRIPTR; §2.1 package list | §1.3 class diagram + DeSCRIPTR | §1.4 class diagram + DeSCRIPTR | §1.1 class diagram + DeSCRIPTR |
| **Sat 12** | DDD done | PhaseService op-specs; State/Observer/Singleton; glossary | BudgetService op-specs; Strategy; mappings | TaskService op-specs; Factory; rationale | ProjectService op-specs; ProjectsFacade; mappings |
| **Sun 13** | Shared skeleton | Backend skeleton, EventBus; wire four modules | DB runner and users first; then project-linked shared tables, seed, uploads | Frontend skeleton, i18n and login/authentication | Commit `IProjectsFacade`; after users table, create project/membership/invitation schema |
| **Mon 14** | Data + business | Phases tables first by noon, repositories, State, facade stubs | Budget tables after phases, repositories, Strategy, facade, close-on-approval | Tasks tables after phases, repository, Factory, facade, handlers | Project repositories, invitation states, ProjectService and ProjectsFacade |
| **Tue 15** | API + first pages | Real facades; phase routes and phase/report pages | Budget routes and budget/expense pages; NotificationService | Task routes, board, My Tasks and photo detail | Project routes, project list/create, invite, accept and member pages |
| **Wed 16** | Integration · **feature freeze at night** | Approve/correction UI; phase overview; end-to-end demo | Confirm/dispute, 80/100% warnings, notification bell | Correction tasks, overdue flag, phone layout | Validate role access and membership/invitation flows with all modules |
| **Thu 17** | Finish | Fix bugs, check DDD vs. code, README "How to run" | Demo seed data, fix bugs, check DDD vs. code | Fix bugs, check DDD vs. code, export docs to PDF if needed | Check DDD vs. code, document packages/classes, fix integration bugs |
| **Fri 18** | **Submit** | Merge to `main`, tag `v1.0`, submit the link on Moodle | Rehearse | Rehearse | Rehearse |
Everyone also adds their own module's Albanian and English text (Tue 15 – Wed 16).

## Hand-off order on the two code days with dependencies

**Sun 13:** the pieces depend on each other, so push in this order:

| Time | Who | What | Who waits for it |
|---|---|---|---|
| Morning | A | Bare `backend/` skeleton (Express + TS + layer folders) pushed to `main` | B, C |
| Morning | C | `frontend/` skeleton + i18n (no dependency, start right away) | — |
| Morning | A | `EventBus` (no dependency) | — |
| Morning | A, B, C, D | Each commits their facade interface: `IProjectsFacade`, `IPhasesFacade`, `IBudgetFacade`, `ITasksFacade` | all module owners |
| Morning | A, C | Install approved libraries; wire all four modules into `app.ts` and the client router/menu | everyone |
| Early afternoon | B | MySQL connection + migration runner + `users` table + seed users. Hash passwords with **bcryptjs** in `password_hash`; coordinate with C. | C, D |
| Afternoon | D | Create the `projects`, `project_members` and `project_invitations` tables after B's `users` table | B's project-linked shared tables; C and A |
| Afternoon | B | Create shared `documents` and `notifications` tables after D's project schema; finish uploads | A, C, D |
| Afternoon | C | Login API + authentication middleware (uses B's `users` table); project-role checks use D's facade | A, D |
| Evening | D | Project/member API using B's database and C's auth guard | all module teams |

**Sun 13 / Mon 14:** each person writes the migration script for their own tables (`database/README.md`). D's project tables follow B's `users` table on Sun 13; A's phases migration is merged first on Mon 14 before B/C's phase-dependent migrations.
1. A's `phases` script is merged to `main` first, by noon, because B's `expenses` and C's `tasks`
   have foreign keys to `phases`.
2. B and C then add their phase-dependent scripts. After every `git pull`, everyone runs
   `npm run db:migrate`, so all four databases stay identical.

## Gates (don't start the next stage until the gate is met)

| End of | Gate |
|---|---|
| Tue 8 | Scope line fixed. Conceptual model has 8–10 classes with attributes, multiplicities, an aggregation and an inheritance, and every module visible. |
| Wed 9 | The 4 facade interfaces (§4.x "I") are agreed. They are the contract between modules. |
| Thu 10 | SAD complete: every section in `docs/2-sad/SAD.md` filled. |
| Sat 12 | DDD complete; its package list matches `03-architecture.md`. |
| Sun 13 | You can log in as each of the 4 roles and see an empty page for each module. |
| Tue 15 | Phases uses the real `TasksFacade` and `BudgetFacade`; Phases, Budget and Tasks use D's real `ProjectsFacade` for access checks; no stubs left. |
| Wed 16 | The 6-step demo story below works from start to finish. After this, no new features. |
| Thu 17 | Docs and code agree (packages, class names, patterns); README table final. |

## Scope line (fix it on Tue 8)

The documents must describe exactly what you build. Fix this line at the Tue 8 meeting, before anyone
writes DeSCRIPTR. The proposed must / cut lists are in `00-overview.md` under "Scope".

If you fall behind, drop items from the cut list. Never drop must-have items after Tue 8.

## Demo story for the defense

1. The owner, living in Switzerland, creates the house project, invites the company, architect and 2
   workers, and each invitee accepts their invitation.
2. The company creates the phases (Themelet, Muret, Çatia). The owner sets a budget for each phase.
3. The company creates tasks for Themelet. Workers mark them done from their phones, with photos.
4. The company records expenses with invoices. The owner confirms one expense, disputes another, and
   gets the 80% budget warning.
5. The company submits Themelet. The owner sees the photos, costs and tasks, and requests a
   correction.
6. A correction task appears by itself. The company completes it and resubmits. The owner approves,
   and the phase's budget and tasks close.

## Daily routine

- **Morning (10 min call):** what I pushed yesterday, what I push today, what blocks me.
- **During the day:** small commits on your own branch. Open a PR when a piece works.
- **Evening:** push, and review the PR you are assigned to:

  | Reviewer | Reviews PRs from |
  |---|---|
  | A | B |
  | B | C |
  | C | D |
  | D | A |
