# NdërtoKS: Project Plan and Work Split

Course: Dizajni i Sistemit të Softuerit, Kolegji UBT (2026)
**Deadline: Friday 18 December 2026**
Team: 4 students, all full-stack, each working with an AI tool (Claude Code, Cursor or Codex)
Stack: React + Node.js (TypeScript) + MySQL (XAMPP) · Documents: Albanian · UI: Albanian + English

## The three documents, in short

- **Modeli konceptual** (conceptual model): one UML class diagram of the real-world things the app
  deals with (house, phase, expense, task…), plus a short text describing each. It says *what* exists,
  not how it is programmed.
- **SAD** (*Software Architecture Document*): the big-picture design.
    - how the system splits into modules and which architectural style it uses
    - how the modules talk to each other (interfaces, states, a sequence diagram)
    - which quality goals matter (the utility tree)
    - why you chose this design
- **DDD** (*Detailed Design Document*): the zoomed-in design of each module.
    - its classes (class diagrams)
    - exact operations with pre- and post-conditions (op-specs)
    - the package list
    - how everything maps to the conceptual model and the SAD

  The code must match it.

## The split

The team has four members and plans four vertical modules. The original course brief in
`Kerkesat_e_Projektit.docx` (not included here) was previously interpreted as requiring three modules
for three students. Confirm this four-person interpretation with the professor before submission:

| Module | Code name | Owner | The owner's question it answers |
|---|---|---|---|
| **Projekti & Anëtarësia** (Projects & Membership) | `projects` | Person D | Who belongs to this building project, and what can they do? |
| **Fazat & Aprovimi** (Phases & Approval) | `phases` | Person A | How far has the work got, and do I accept it? |
| **Buxheti & Shpenzimet** (Budget & Expenses) | `budget` | Person B | Where did the money go? |
| **Detyrat & Afatet** (Tasks & Deadlines) | `tasks` | Person C | Who is doing what, and by when? |

Shared work (authentication, skeletons, uploads, notifications and translations) is split among the
four people. Project creation, invitations and membership rules belong to the `projects` module.

## Confirm these first

- [ ] **Who is A, B, C and D.** Phases is the hub and calls the other domain modules, so give it to whoever is most
      comfortable with state logic and integration.
- [ ] **The scope line, on Tue 8 Dec.** Agree on the must-have / cut lists below before anyone writes
      the SAD. The documents must describe exactly what you build.
- [ ] **Questions for the professor** (A coordinates with the team):
    1. Is React + Node with TypeScript accepted for the OOP rule?
    2. May the shared skeleton start before the DDD is done? Rule 2.1 puts code after the DDD.
       `04-schedule.md` assumes "no", and shows what changes if the answer is "yes".
    3. Does a four-person team submit four modules, or must it still submit exactly three? The
       current plan uses four; get this confirmed before treating the SAD/DDD module count as final.
- [ ] **The missing DDD example.** The AquaLush files cover the conceptual model, the utility tree and
      the SAD (B.8–B.10), but only the first page of the DDD (B.11). Get the rest of B.11 from the
      textbook (Fox, *Introduction to Software Engineering Design*, Appendix B) before Fri 11 Dec.
- [ ] **Whether this plan folder goes in the repo.** The repo is public and graded, so the professor
      can read `docs/plan/` too. That's fine, but it's the team's choice.

## Files

| File | Contents |
|---|---|
| `docs/plan/00-overview.md` | This page: the split, decisions to confirm, course rules, scope |
| `docs/plan/01-modules.md` | The 4 modules in detail, roles, how the modules talk, the main cross-module flow |
| `docs/plan/02-shared-work-and-documents.md` | Shared tasks by person; who writes what in the conceptual model, SAD and DDD |
| `docs/plan/03-architecture.md` | Layered + event-driven style, package tree, tech stack, design patterns |
| `docs/plan/04-schedule.md` | Day-by-day schedule 7–18 Dec, gates, demo story, daily routine |
| `docs/plan/tasks-person-A-phases.md` | Person A's checklist, day by day, with file paths |
| `docs/plan/tasks-person-B-budget.md` | Person B's checklist |
| `docs/plan/tasks-person-C-tasks.md` | Person C's checklist |
| `docs/plan/tasks-person-D-projects.md` | Person D's checklist |
| `docs/1-conceptual-model/README.md` | Conceptual model template: headings and owners only |
| `docs/2-sad/SAD.md` | SAD template, in the course's section order, with an owner per section |
| `docs/3-ddd/DDD.md` | DDD template, the same way |
| `AGENTS.md` | Rules every AI tool follows: who owns what, frozen contracts, Git, database, language |
| `CLAUDE.md`, `.cursor/rules/ndertoks.mdc` | Pointers so Claude Code and Cursor load `AGENTS.md` (Codex reads it directly) |
| `database/README.md` | MySQL/XAMPP setup and the rules for migration scripts |
| `README.md` | Repo README with the responsibility table the course requires (rows left empty) |
| `CONTRIBUTING.md` | Git setup, daily workflow, who reviews whom, rules |

## Course rules that shape the split

These come from `Kerkesat_e_Projektit.docx`:

1. **Order:** conceptual model → SAD → DDD → code built on those models.
2. **Modules = members (team interpretation).** This plan assigns one module per each of four students. The four-module interpretation needs professor approval because the course brief was previously read as requiring exactly three.
3. **What a module is:** a functional unit from the problem domain, with its own interface (services
   it provides and requires) and a clear place in the architectural style. It must use, or provide,
   at least one service of another module. Modules are not separate apps.
4. **Not a module:** authentication, a simple CRUD for one model, or a layer or infrastructure piece
   ("UI", "data layer", "DB connection").
5. **Layered style:** a module cuts through all layers. Each student writes their module's classes in
   presentation, business and data.
6. **Shared work:** architecture skeleton, auth, uploads, notifications and config are coordinated
   across the group. Each person owns one vertical module and contributes commits to shared work.
7. **Git:**
    - The GitHub repo must be public, with its link submitted on Moodle.
    - Commits must be continuous and the work equal.
    - Everyone commits from their own account.
    - If this is not visible in the Git history, the group gets **0 points at the defense**.
    - The README must contain the table: member · module · packages/classes.
8. **Code:**
    - Object-oriented.
    - Follows the SAD's style and the DDD's package structure.
    - Uses at least 2 design patterns, visible in both the design and the code.

## Scope (proposed; fix it on Tue 8 Dec)

**Must-have.** Describe it in the documents and build it by Wed 16 Dec. It is exactly what the demo
story in `04-schedule.md` needs.

- **Login and projects:** authenticate users; assign project-scoped OWNER, COMPANY, ARCHITECT and
  WORKER roles; create a project; invite existing users by email,
  accept or revoke invitations and remove members (`projects` module)
- **Phases:**
    - create a phase, start it, add progress reports with photos
    - submit for approval; the owner approves or requests a correction; resubmit
- **Overview:** the project overview and phase detail screens, with costs and the task summary
- **Budget:**
    - budget per phase; expenses with an invoice upload
    - the owner confirms or disputes an expense
    - cost summary; warnings at 80% / 100%
    - the budget closes when its phase is approved
- **Tasks:**
    - create and assign tasks; "My tasks" on a phone
    - status with photo proof; an overdue flag computed from the deadline
    - correction tasks created from the owner's request; tasks close when the phase is approved
- **Notifications and languages:** the EventBus plus in-app notifications (a bell icon);
  Albanian + English
- **Patterns:** Facade, Observer, Singleton, State, Strategy, Factory

**Implemented additions beyond the original demo scope.** The current implementation also includes a
calendar with monthly, weekly, daily and agenda views; it combines phase dates, task deadlines and
expenses, and stores manually created events in browser `localStorage`. The project dashboard also
persists dashboard metadata, user preferences and recent projects, and stores monthly progress
snapshots. These additions are described in the SAD and DDD; they are not prerequisites of the
original demo story above.

**Cut first.** Leave these out of the documents unless you decide on Tue 8 to keep them:

- Architect features: inspection notes and plan uploads (the architect can only view)
- A documents page for contracts and plans
- Budget charts (a table is enough)
- An hourly overdue job and the `TaskOverdue` notification
- Email or push notifications, German, online payments, chat, maps, a native mobile app, more than
  one currency
