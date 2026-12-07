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
`tasks-person-A-phases.md`, `tasks-person-B-budget.md` or `tasks-person-C-tasks.md`.

## Day by day

| Day | Goal | Person A · Phases | Person B · Budget | Person C · Tasks |
|---|---|---|---|---|
| **Mon 7** | Setup | Push the starter files (if you created the repo); everyone: README row, `ME.local.md`, AI check, XAMPP + version row | same | same |
| **Tue 8** | Conceptual model + scope line | Diagram in `docs/1-conceptual-model/`; describe Project, Phase, ProgressReport, PhaseReview; email the professor | Describe Expense, Invoice, Document | Describe Task, Photo, User |
| **Wed 9** | SAD part 1 | SAD §2 style, §3.1 package diagram, §4.1 decomposition, §4.2 R + I | SAD §1 product overview, §4.3 R + I | SAD §3.2 sequence diagram, §4.4 R + I |
| **Thu 10** | SAD done | §4.2 S C P T R, own scenarios in §5.2 | §4.3 S C P T R, own scenarios, §5.1 utility tree, §6 mapping | §4.4 S C P T R, own scenarios, §5.3 detailed scenario, §7 rationale |
| **Fri 11** | DDD part 1 | DDD §1.1 class diagram + DeSCRIPTR, §2.1 package list | DDD §1.2 class diagram + DeSCRIPTR | DDD §1.3 class diagram + DeSCRIPTR |
| **Sat 12** | DDD done | §2.2 op-specs `PhaseService`, §4 State/Obbackend/Singleton, §6 glossary | §2.2 op-specs `BudgetService`, §4 Strategy, §3 mapping | §2.2 op-specs `TaskService`, §4 Factory, §5 rationale |
| **Sun 13** | Shared skeleton | `backend/` skeleton, `EventBus`, projects + invites API | MySQL connection, migration runner, base tables, seed users, file uploads | `frontend/` skeleton, i18n sq/en, login (JWT) + roles |
| **Mon 14** | Data + business | Phases tables script (first, by noon), repositories, State classes, `PhasesFacade` (with stubs) | Budget tables script, repositories, Strategy, `BudgetFacade`, close-on-approval | Tasks tables script, repository, `TaskFactory`, `TasksFacade`, event handlers |
| **Tue 15** | API + first pages | **Real facades instead of stubs**; phase routes; pages: projects + invite, phase list, phase detail, report form | Budget routes; pages: budget table, expenses, add expense; `NotificationService` | Task routes; pages: task board, my tasks (phone), task detail + photo |
| **Wed 16** | Integration · **feature freeze at night** | Approve/correction UI; project overview; run the demo story end to end | Confirm/dispute; 80/100% warnings; notification bell | Correction tasks; overdue flag; phone layout |
| **Thu 17** | Finish | Fix bugs, check DDD vs. code, README "How to run" | Demo seed data, fix bugs, check DDD vs. code | Fix bugs, check DDD vs. code, export docs to PDF if needed |
| **Fri 18** | **Submit** | Merge to `main`, tag `v1.0`, submit the link on Moodle | Rehearse | Rehearse |

Everyone also adds their own module's Albanian and English text (Tue 15 – Wed 16).

## Hand-off order on the two code days with dependencies

**Sun 13:** the pieces depend on each other, so push in this order:

| Time | Who | What | Who waits for it |
|---|---|---|---|
| Morning | A | Bare `backend/` skeleton (Express + TS + layer folders) pushed to `main` | B, C |
| Morning | C | `frontend/` skeleton + i18n (no dependency, start right away) | — |
| Morning | A | `EventBus` (no dependency) | — |
| Morning | A, B, C | Each commits their facade interface: `IPhasesFacade`, `IBudgetFacade`, `ITasksFacade` | A's stubs |
| Morning | A, C | All approved libraries installed, and all three modules wired into `app.ts` and the client router/menu | everyone |
| Early afternoon | B | MySQL connection + migration runner + base tables script + seed users. Passwords are hashed with **bcryptjs** in a column named `password_hash`; agree this with C. | C, A |
| Afternoon | C | Login API + auth middleware + role guard (uses B's `users` table) | A |
| Evening | A | Projects + invites API (uses B's tables and C's guard) | — |

**Mon 14:** each person writes the migration script for their own tables (`database/README.md`).
1. A's `phases` script is merged to `main` first, by noon, because B's `expenses` and C's `tasks`
   have foreign keys to `phases`.
2. B and C then add their scripts. After every `git pull`, everyone runs `npm run db:migrate`, so all
   three databases stay identical.

## Gates (don't start the next stage until the gate is met)

| End of | Gate |
|---|---|
| Tue 8 | Scope line fixed. Conceptual model has 8–10 classes with attributes, multiplicities, an aggregation and an inheritance, and every module visible. |
| Wed 9 | The 3 facade interfaces (§4.x "I") are agreed. They are the contract between modules. |
| Thu 10 | SAD complete: every section in `docs/2-sad/SAD.md` filled. |
| Sat 12 | DDD complete; its package list matches `03-architecture.md`. |
| Sun 13 | You can log in as each of the 4 roles and see an empty page for each module. |
| Tue 15 | Phases uses the real `TasksFacade` and `BudgetFacade`; no stubs left. |
| Wed 16 | The 6-step demo story below works from start to finish. After this, no new features. |
| Thu 17 | Docs and code agree (packages, class names, patterns); README table final. |

## Scope line (fix it on Tue 8)

The documents must describe exactly what you build. Fix this line at the Tue 8 meeting, before anyone
writes DeSCRIPTR. The proposed must / cut lists are in `00-overview.md` under "Scope".

If you fall behind, drop items from the cut list. Never drop must-have items after Tue 8.

## Demo story for the defense

1. The owner, living in Switzerland, creates the house project and invites the company, the architect
   and 2 workers.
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
  | C | A |
