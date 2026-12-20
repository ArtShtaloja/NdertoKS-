# Person D: Projekti & Anëtarësia (Projects & Membership)

**Your module:** `projects` · **Your pattern:** Facade · **Your module files:** project and membership
code in the `projects/` folders · **You review PRs from:** A

This module owns project creation, invitations, project roles, membership state and project access
checks. Authentication remains shared work owned by C; shared database infrastructure remains owned
by B. Draw diagrams as Mermaid blocks inside the Markdown.

## Tue 8 Dec: Setup and conceptual model

- [ ] Accept the GitHub invite, clone, and set your Git name and email (`CONTRIBUTING.md` §1).
- [ ] Add your row to `README.md` and create `ME.local.md` with your Person D/module identity.
- [ ] In `docs/1-conceptual-model/README.md`, describe **Project** and its User–Project membership
      relationship: role, `ACTIVE` / `REMOVED` membership status and multiplicity; describe invitation
      status separately as `INVITED` / `REVOKED`, with acceptance recorded in `acceptedAt`.
- [ ] Keep the model within the course's 8–10-class limit; represent membership on the association,
      not as extra classes.
- [ ] Confirm with the professor whether a four-person team may submit four modules.

## Wed 9 Dec: SAD part 1

- [ ] Write SAD §4.2 for Module D: responsibilities and the `ProjectsFacade` interface table.
- [ ] Agree with A, B and C on the `assertProjectRole` contract they need for authorization.
- [ ] Add Module D to the SAD decomposition and package/dependency diagrams.

## Thu 10 Dec: SAD done

- [ ] Complete Module D's states, collaborations, properties, transitions and relationships.
- [ ] Add at least two measurable quality scenarios for membership security and invitation usability.
- [ ] Add `ProjectInvitationCreated` and `ProjectMemberAdded` events to the shared catalog with exact payloads.
- [ ] Review C's SAD PR.

## Fri 11 Dec: DDD part 1

- [ ] Add the Module D class diagram and mid-level DeSCRIPTR in `docs/3-ddd/DDD.md`.
- [ ] Include `ProjectController`, `ProjectsFacade`, `ProjectService`, invitation state handling,
      `ProjectRepository`, `ProjectMemberRepository` and `InvitationRepository`.
- [ ] Check that A's package list includes the `projects` package in all three layers and the client.

## Sat 12 Dec: DDD done

- [ ] Write op-specs for `ProjectService`: `createProject`, `inviteMember`, `acceptInvitation`,
      `revokeInvitation`, `removeMember`, `listMyProjects`, `listMyInvitations`,
      `listProjectMembers` and `assertProjectRole`.
- [ ] Write the `ProjectsFacade` paragraph for DDD §4 and add D's rows to the model mappings.
- [ ] Check that facade calls, events, project roles and invitation states match the SAD.

## Sun 13 Dec: Module wiring and database hand-off

- [ ] Commit `backend/src/business/projects/IProjectsFacade.ts` from the agreed SAD contract.
- [ ] After B creates the shared `users` table, write the `projects`, `project_members` and
      `project_invitations` migration under `database/migrations/`.
- [ ] Ensure B can then create any shared document tables that reference `projects`.
- [ ] Fill only the already-wired project module entry files; never edit `app.ts`, the client router,
      or the menu.
- [ ] Once C has provided the auth guard, implement the initial create/list/access-check API endpoints.

## Mon 14 Dec: Data and business

- [ ] Build `ProjectRepository`, `ProjectMemberRepository` and `InvitationRepository` in
      `backend/src/data/projects/`.
- [ ] Implement invitation status `INVITED → REVOKED` and membership removal `ACTIVE → REMOVED`;
      accepting an invitation records `acceptedAt` and creates an `ACTIVE` membership.
- [ ] Implement `ProjectService` and `ProjectsFacade` with owner-only invite/remove rules and active
      membership checks.
- [ ] Publish `ProjectInvitationCreated` and `ProjectMemberAdded` using the shared EventBus.

## Tue 15 Dec: API and first pages

- [ ] Add the project controller/routes in `backend/src/presentation/projects/` for create, list,
      invite, accept, revoke and remove operations.
- [ ] Build project list/create, member list and invite/accept pages in `frontend/src/modules/projects/`.
- [ ] Add Albanian and English labels in `frontend/src/locales/{sq,en}/projects.json`.

## Wed 16 Dec: Integration and feature freeze

- [ ] Make the owner, company, architect and worker flows respect project membership and role checks.
- [ ] Verify projects cannot be read by non-members and removed members lose access.
- [ ] Run the demo story with A, B and C, including invitations and acceptance.
- [ ] Fix integration bugs before the feature freeze.

## Thu 17 Dec: Finish

- [ ] Check DDD §1.1 and §2.2 against the `projects` code and database schema.
- [ ] Update your README responsibility row with actual packages and classes.
- [ ] Rehearse the module explanation: membership lifecycle, `ProjectsFacade` and one op-spec.

## Fri 18 Dec: Submit

- [ ] Check the submission with A and attend the final rehearsal.
