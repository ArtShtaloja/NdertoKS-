# How We Work

The course grades the Git history. Commits must be **continuous** (every day, not one big commit at
the end) and **equal**, and **each member must commit from their own account**. If the history doesn't
show this, the group gets 0 points at the defense.

## 1. Setup (each member, once)

```bash
git clone https://github.com/<owner>/<repo>.git ndertoks-repo
cd ndertoks-repo
git config user.name  "Your Name"
git config user.email "the-email-on-your-github-account@example.com"
```

These settings apply to this repo only. The email **must** be the one on your GitHub account.
Otherwise GitHub can't link your commits to you, and your work doesn't count. Check it after your
first push: your avatar should appear next to the commit on GitHub.

## 2. Daily workflow

```bash
git checkout main
git pull
git checkout -b feature/budget-expense-form    # one branch per piece of work
# ... work, then commit small and often:
git add <the files you changed>
git commit -m "budget: add expense form"
git push -u origin feature/budget-expense-form
```

Then open a **pull request** on GitHub. Your reviewer checks it and merges it.

| Author | Reviewer |
|---|---|
| A | B |
| B | C |
| C | D |
| D | A |

**Merge with "Create a merge commit"**, not "Squash and merge". Squashing turns all your commits into
one, which hides your continuous work.

## 3. Commit messages

Use the format `<area>: <what changed>`. The area is one of `projects`, `phases`, `budget`, `tasks`, `shared` or
`docs`.

```
phases: add approve transition
budget: store amounts in cents
docs: SAD 4.3 interface of BudgetFacade
```

## 4. Rules

- **Commit every day you work.** Documents count: a SAD section is a commit.
- **Only commit from your own account.** Never on someone else's laptop, and never on someone's behalf.
- **When you help someone, the module's owner types and commits.**
- **Tell the owner before you change their files.**
- **The database follows `database/README.md`.** One new script per change, named with a timestamp.
  Never edit a script that is on `main`, and write scripts only for your own tables. After every
  `git pull`, run the new scripts.
- **AI tools follow `AGENTS.md`.** Each person keeps a gitignored `ME.local.md` saying whether they
  are A, B, C or D.
- **Never commit** `.env`, `uploads/` or `node_modules/` (`.gitignore` already blocks them).
- **Keep `main` working.** Anything unfinished stays on your branch.
