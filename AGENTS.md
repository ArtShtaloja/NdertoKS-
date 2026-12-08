# AGENTS.md: Rules for Every AI Working on NdërtoKS

Four students build NdërtoKS, each with their own AI tool (Claude Code, Cursor or Codex). These rules
stop the four AIs from colliding. The plan itself lives in `docs/plan/`; this file only gives rules
and points to it.

## 1. Who you work for

- Read `ME.local.md` in the repo root. It says whether you work for Person A, B, C or D. The file is
  gitignored, so each laptop has its own.
- If it is missing, ask the human: "Are you Person A, B, C or D?" Then offer to create it. **Never guess.**
  Example content: `I am Person B (Buxheti & Shpenzimet, module budget). GitHub: <username>.`

| Person | Module | Module folders you may edit |
|---|---|---|
| D | Projekti & Anëtarësia (`projects`) | `backend/src/{presentation,business,data}/projects/`, `frontend/src/modules/projects/`, `frontend/src/locales/{sq,en}/projects.json`, `database/migrations/*_projects_*.sql` |
| A | Fazat & Aprovimi (`phases`) | `backend/src/{presentation,business,data}/phases/`, `frontend/src/modules/phases/`, `frontend/src/locales/{sq,en}/phases.json`, `database/migrations/*_phases_*.sql` |
| B | Buxheti & Shpenzimet (`budget`) | `backend/src/{presentation,business,data}/budget/`, `frontend/src/modules/budget/`, `frontend/src/locales/{sq,en}/budget.json`, `database/migrations/*_budget_*.sql` |
| C | Detyrat & Afatet (`tasks`) | `backend/src/{presentation,business,data}/tasks/`, `frontend/src/modules/tasks/`, `frontend/src/locales/{sq,en}/tasks.json`, `database/migrations/*_tasks_*.sql` |

Your person may also edit their shared files (section 4) and their sections of the documents (each
section is marked `Owner: A`, `B`, `C` or `D`).

## 2. What to work on, and when

The order is fixed by the course, and the professor grades the Git history:

| Dates | Work | What you may create |
|---|---|---|
| Mon 7 – Tue 8 Dec | Setup, conceptual model | documents only |
| Wed 9 – Sat 12 Dec | SAD, then DDD | documents only |
| Sun 13 – Thu 17 Dec | Code that follows the DDD | code in your person's folders |
| Fri 18 Dec | Submission | fixes only, no new features |

- **Don't create or change any code before the DDD is finished on Sat 12.** That covers `backend/`,
  `frontend/` and the `.sql` files in `database/`. The only exception: your human says the professor
  allowed an earlier start.
- **Your person's tasks for today:** the checklist for your letter in `docs/plan/tasks-person-*.md`.
- **On Sun 13 and Mon 14, follow the hand-off order** in `docs/plan/04-schedule.md`.

## 3. Which document wins

When two sources disagree, the higher one wins:

1. `docs/3-ddd/DDD.md` (once written)
2. `docs/2-sad/SAD.md`
3. `docs/1-conceptual-model/README.md`
4. `docs/plan/*`, the first draft

If the code and the DDD disagree, stop and tell your human. Don't silently change either one.

## 4. Boundaries

- Edit only your person's module folders, their document sections and their shared files.
- Never edit another person's module, even to "fix" something. Tell your human what you found.
- Call other modules only through their facades: `ProjectsFacade`, `PhasesFacade`, `BudgetFacade`, `TasksFacade`.
  Never import another module's services or repositories.
- Build only what is on the must-have list (`docs/plan/00-overview.md`, section "Scope"). Add no
  extra features.

| Shared file or folder | Owner |
|---|---|
| `backend/` skeleton (app setup, config, error handler, `package.json`), `EventBus` + event types | A |
| `database/` (README, migration runner, seed, shared tables), file uploads (`FileStorage`), notifications | B |
| `frontend/` skeleton (router, layout, API client, `package.json`), login/authentication, i18n setup, `locales/*/common.json` | C |
| `AGENTS.md`, `CLAUDE.md`, `README.md`, `CONTRIBUTING.md`, `docs/plan/` | whole team: change only when your human asks |

**Exceptions: edit only your own row.**
- The responsibility table in `README.md`
- The version table in `database/README.md`

Pull `main` right before you edit, and merge these PRs one at a time.

**Wiring is done once, by the skeleton owners, on Sun 13.** After that, each AI works only inside its
own folders:

- **Server (A):**
    - `backend/src/app.ts` already mounts `/api/projects`, `/api/phases`, `/api/budget` and `/api/tasks` from each
      module's `backend/src/presentation/<module>/routes.ts`.
    - At startup it already calls each event-producing module's `registerEventHandlers(bus)` from
      `backend/src/business/<module>/index.ts`.
- **Client (C):** the router and menu already include each module's
  `frontend/src/modules/<module>/routes.tsx`.
- **Libraries:** A installs the whole approved list in `backend/package.json`, and C does the same in
  `frontend/package.json`. After Sun 13, nobody edits a `package.json` without the team's OK.
- **Your files:** fill in your module's entry files. Never edit `app.ts`, the router or the menu.

## 5. Frozen contracts

The four modules depend on these. **Never change them on your own.** If one must change, stop and
tell your human: the team agrees first, then the DDD changes, then the code.

- Facade method names, parameters and return shapes (SAD §4 "I", then the DDD)
    - Each owner commits their interface on Sun 13: `backend/src/business/projects/IProjectsFacade.ts` (D), `backend/src/business/phases/IPhasesFacade.ts`
      (A), `.../budget/IBudgetFacade.ts` (B), `.../tasks/ITasksFacade.ts` (C).
    - Stubs and callers use these interfaces. Never write your own copy.
- Event names and their data (the event catalog in `docs/plan/01-modules.md`, then the SAD)
- Table and column names (`database/migrations/`)
- API routes, always under `/api/<module>/...`

## 6. Code rules

- **Language:** TypeScript, object-oriented: classes, interfaces, access modifiers.
- **Layers:** presentation → business → data, never upward and never skipping one. The folder tree is
  in `docs/plan/03-architecture.md`.
- **Naming:** identifiers in English. Classes in PascalCase, methods in camelCase, and each file
  named after its class (`PhaseService.ts`).
- **Money and dates:** money as integer euro cents (`amountCents`). Dates as ISO strings in the API.
- **UI text:** never hardcoded. It goes in `frontend/src/locales/sq/<module>.json` and
  `frontend/src/locales/en/<module>.json`.
- **Dependencies:** npm only, never yarn or pnpm. Use only the approved libraries in
  `docs/plan/03-architecture.md`, and ask your human before adding anything else.
- **Leave other files alone:** don't reformat, rename or move files the task doesn't need.
- **Keep it simple:** your student must explain every line at the oral defense.

## 7. Database

The database is MySQL (MariaDB in XAMPP), and every change is a SQL script in Git. **Read
`database/README.md` before touching the database.**

- Never edit a migration script that is already on `main`. Write a new one.
- When a script is merged, its timestamp must be **later than the newest script on `main`**. If
  someone merged after you wrote yours, rename yours first. That's allowed because it isn't on `main`
  yet.
- Only create or alter your person's own tables.
- Never drop or reset a database without your human's OK.
- Never type a password hash by hand. The seed generates it with the same bcrypt library the login uses.

## 8. Documents

- **Write the documents in Albanian.** Keep technical terms as they are: SAD, DDD, DeSCRIPTR,
  op-spec, and class and method names.
- **Code, identifiers and commit messages are in English.** UI text exists in both Albanian and
  English.
- **Follow the AquaLush format** ("Format tips" in `docs/plan/02-shared-work-and-documents.md`).
- **Diagrams are Mermaid blocks** inside the Markdown.

## 9. Git

- Work on your human's feature branch (`feature/<module>-<short-name>`). **Never commit or push to
  `main`.**
- Commit only when your human asks, using the format `<area>: <what changed>` (see `CONTRIBUTING.md`).
- Never change the Git config (user name or email). Never force-push or rewrite history.
- Never commit `.env`, `uploads/`, `node_modules/` or `*.local.md`.
- If `package-lock.json` conflicts, take `main`'s version and run `npm install` again.

## 10. At the end of every task

Tell your human, in 3–5 lines:

- which files you changed
- which SAD or DDD section the change implements
- anything that touches another person's module or a frozen contract
- what they should check before committing

## Day-1 check (for the humans)

Ask your AI: **"Which module do I own, and which folders may you edit?"** If it can't answer from this
file, your tool didn't load it.
