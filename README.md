# NdërtoKS

A web platform for people in the diaspora to follow and manage the building of their house in
Kosovo from abroad. It covers phases, progress photos, approval of finished work, budget against
spending, invoices, and tasks with deadlines, all in one place.

Course project: Dizajni i Sistemit të Softuerit, Kolegji UBT, 2026 · Deadline: 18 December 2026

## Tabela e përgjegjësive / Responsibilities

Each member fills in their own row and commits it from their own account.

| Anëtari (Member) | GitHub | Moduli (Module) | Paketat (Packages) | Klasat (Classes) |
|---|---|---|---|---|
| | | Fazat & Aprovimi (`phases`) | | |
| | | Buxheti & Shpenzimet (`budget`) | | |
| | | Detyrat & Afatet (`tasks`) | | |

### Puna e përbashkët / Shared work

| Part | Module letter | Member |
|---|---|---|
| Backend skeleton, EventBus, projects and invites | A | |
| Database (MySQL via XAMPP, migration scripts), file uploads, notifications, demo data | B | |
| Frontend skeleton, login and roles, translations (sq/en), PDF export of the documents | C | |
| Conceptual model, SAD and DDD shared sections | A, B, C | see `docs/plan/02-shared-work-and-documents.md` |

## Documents

| Document | File |
|---|---|
| Conceptual model (Modeli konceptual) | [`docs/1-conceptual-model/README.md`](docs/1-conceptual-model/README.md) |
| Software Architecture Document (SAD) | [`docs/2-sad/SAD.md`](docs/2-sad/SAD.md) |
| Detailed Design Document (DDD) | [`docs/3-ddd/DDD.md`](docs/3-ddd/DDD.md) |
| Team plan and schedule | [`docs/plan/`](docs/plan/00-overview.md) |

## Repository structure

```
client/     React + Vite + TypeScript (presentation)
server/     Node.js + Express + TypeScript (presentation, business and data layers)
database/   MySQL migration scripts and seed data (see database/README.md)
docs/       Conceptual model, SAD, DDD, team plan
AGENTS.md   Rules for the AI tools the team uses (CLAUDE.md and .cursor/ point to it)
```

The full package tree is in [`docs/plan/03-architecture.md`](docs/plan/03-architecture.md).

## How to run

<!-- Written on Thu 17 Dec, once the code exists. -->

## How we work

See [`CONTRIBUTING.md`](CONTRIBUTING.md).
