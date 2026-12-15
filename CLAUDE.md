# NdërtoKS: Claude Code Instructions

The team's rules for every AI tool (Claude Code, Cursor, Codex) are in AGENTS.md. Read it and follow it
before doing anything:

@AGENTS.md

## Kontekst i kontrolluar për Personin C

Ky përmbledhje ndihmon punën në `tasks`; `AGENTS.md`, DDD-ja dhe SAD-i mbeten burimet autoritative.

- Pronari: Personi C · Moduli: `tasks` (Detyrat & Afatet) · Modeli: Factory.
- Fushëveprimi: krijimi dhe caktimi i detyrave në fazë, përditësimi i statusit me foto dëshmuese,
  listat “My tasks” dhe detyrat e fazës, përmbledhja për A, shënimi i vonesave gjatë leximit,
  krijimi i detyrës së korrigjimit nga `CorrectionRequested` dhe mbyllja e fazës për detyra të reja
  pas `PhaseApproved`.
- Kontrata publike është `backend/src/business/tasks/ITasksFacade.ts`; mos i ndrysho emrat,
  parametrat ose format e rezultateve pa marrëveshjen e ekipit dhe përditësimin paraprak të DDD-së.
- Skedarët e modulit që mund të ndryshohen janë `backend/src/{presentation,business,data}/tasks/`,
  `frontend/src/modules/tasks/`, `frontend/src/locales/{sq,en}/tasks.json` dhe
  `database/migrations/*_tasks_*.sql`. `CLAUDE.md` është skedar i përbashkët; ndryshimet këtu
  bëhen vetëm me kërkesën e njeriut.
- Varësitë ndërmodule kalojnë vetëm përmes `ProjectsFacade` dhe `EventBus`. Fotografitë varen nga
  shërbimi i përbashkët `FileStorage`; mos krijo API ose kontratë të re për të pa marrëveshjen me B.
- Pikat e hapura të DDD §2.1 (identiteti i thirrësit; marrja e `projectId` nga faza; vendndodhja dhe
  verifikimi i `FileStorage`) duhen dakorduar para kodit që varet prej tyre. Afati parazgjedhur i
  detyrës korrigjuese gjithashtu kërkon vlerë të dakorduar. Mos i zgjidh duke ndryshuar kontrata të
  ngrira ose skedarë të moduleve të kolegëve.
- Në kontrollin e 16 dhjetorit 2026, dega `main` kishte vetëm migrimin e përbashkët të përdoruesve;
  migrimi i detyrave duhet të vijë pasi migrimi i `phases` të jetë në `main`. Ndryshimet lokale te
  `backend/package.json` dhe `backend/package-lock.json` i përkasin working tree-së së njeriut dhe
  duhen lënë të paprekura.
