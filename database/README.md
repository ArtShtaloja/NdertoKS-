# Database: MySQL (MariaDB) via XAMPP

Every change to the database is a SQL script in Git. After `git pull`, each person runs the new
scripts, so all four local databases stay identical.

## Setup (each person, once)

1. **Install XAMPP**, the same version on all four laptops. Start **MySQL** in the XAMPP Control
   Panel.
2. **Create the database** in phpMyAdmin:
   ```sql
   CREATE DATABASE ndertoks CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
3. **Record your version** in the table below. Run `SELECT VERSION();` in phpMyAdmin → SQL. Edit
   only your own row, and pull `main` right before you do.
4. **Set up `backend/.env`** once the server exists (Sun 13). Copy `backend/.env.example` and use the
   XAMPP defaults:
   `DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_USER=root`, `DB_PASSWORD=` (empty), `DB_NAME=ndertoks`.

| Person | XAMPP version | `SELECT VERSION()` |
|---|---|---|
| A | 8.2.4 | 10.4.28-MariaDB |
| B | | |
| C | 8.2.4 | 10.4.28-MariaDB |
| D | | |

XAMPP ships **MariaDB**, not Oracle MySQL. Write SQL that both accept:
- InnoDB tables and utf8mb4
- standard types only, no features that only MySQL 8 has

If a script fails on anyone's laptop, fix it before it is merged.

## Folders

```
database/
├── migrations/   schema changes, run in filename order
└── seed/         demo data
```

## Rules for every change

1. **One change = one new script** in `database/migrations/`, named
   `YYYYMMDD_HHMM_<module>_<what>.sql`, e.g. `20261214_1100_phases_create_tables.sql`.
    - Use the time you write the script. Then the order is clear, and two people's AIs can't pick the
      same name.
    - `<module>` is `projects`, `phases`, `budget`, `tasks` or `shared`.
    - **When you merge, the timestamp must be later than the newest script already on `main`.** If
      someone merged a script after you wrote yours, rename yours before merging; it isn't on `main`
      yet, so that's allowed. Otherwise a fresh `db:reset` runs your script too early, for example
      before the `phases` table exists.
2. **Never edit or rename a script that is on `main`.** To change a table, write a new script with
   `ALTER TABLE`.
3. **Write scripts only for your own tables:**

   | Tables | Owner |
   |---|---|
   | `users`, `documents`, `notifications`, `schema_migrations` | B (shared) |
   | `projects`, `project_members`, `project_invitations` | D (`projects` module) |
   | `phases`, `progress_reports`, `progress_report_photos`, `phase_reviews` | A |
   | `phase_budgets`, `expenses` | B |
   | `tasks` (including `company_member_id`), `task_photos`, `task_phase_closures`, `project_dashboard_metadata`, `user_project_dashboard_preferences`, `user_project_dashboard_recents`, `project_dashboard_progress_snapshots` | C |

   If you need a column in someone else's table, ask its owner to write the script.
4. **Foreign keys to `phases` wait for A's script.** It must be on `main` first (Mon 14, by noon).
   D's project migration requires B's `users` table first. B's `documents` and `notifications`
   tables that refer to projects must run after D's project migration; B's and C's phase-dependent
   scripts come after A.
5. **Conventions:**
    - Every table: `ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`. This is needed
      for ë and ç.
    - Names: tables plural `snake_case`, columns `snake_case`, `id INT AUTO_INCREMENT PRIMARY KEY`.
    - Money: `INT` in cents (`amount_cents`). Statuses: `VARCHAR(30)`. Times: `DATETIME`.
6. **After every `git pull`, run the new scripts:**
    - From Sun 13: `npm run db:migrate` in `backend/`.
    - Until then, by hand: phpMyAdmin → Import, in filename order.

## Seed data

- Demo data goes in `database/seed/`.
- **Users are created by the seed command, never by a SQL file.** Password hashes must come from the
  same bcrypt library the login uses. A hash typed by hand won't work.

## Commands (B builds them on Sun 13)

| Command (in `backend/`) | What it does |
|---|---|
| `npm run db:migrate` | Runs every script in `database/migrations/` that hasn't run yet, in filename order, and records each one in `schema_migrations` |
| `npm run db:seed` | Creates the seed users (hashing their passwords) and loads `database/seed/` |
| `npm run db:reset` | Drops all tables, runs every migration, then the seed. Use it if your database drifts from the others. |
