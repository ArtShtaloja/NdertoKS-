# NdërtoKS: Dokumenti i dizajnit të detajuar (DDD)

<!--
Requirement 3 (Kërkesa 3), from Kerkesat_e_Projektit. Format: the AquaLush DDD (Appendix B.11); get
the full B.11 from the textbook.
Write in Albanian. Keep technical terms (DDD, DeSCRIPTR, op-spec, class and method names) as they are.
Each person writes the sections marked with their letter and commits them from their own account.
The code (Requirement 4) must match this document: the same packages, classes and patterns.
-->

## 1. Niveli i mesëm

### 1.1 Moduli D: Projekti & Anëtarësia
<!-- Owner: D -->

#### Diagram klase
#### DeSCRIPTR

### 1.2 Moduli A: Fazat & Aprovimi
<!-- Owner: A -->

Ky seksion e merr modulin A nga SAD §4.3 dhe e zbërthen në klasa. Klasat ndahen në tri paketa, një
për çdo shtresë: `presentation/phases`, `business/phases` dhe `data/phases`. Specifikimet e plota të
operacioneve janë në §2.2, modeli State në §4.6 dhe `EventBus` në §4.5.

Dy rregulla vlejnë për të gjitha klasat më poshtë:
- Metodat e shtresës së biznesit dhe të të dhënave janë asinkrone (`async`) dhe kthejnë `Promise<T>`.
  Diagramet tregojnë vetëm `T`, që të lexohen më lehtë.
- Identifikuesit janë numra (`number`). Datat kalojnë si tekst ISO, p.sh. `"2026-12-11"`.

**Ndryshimi i vetëm në ndërfaqen e SAD §4.3: parametri `actorId`.** SAD-i e quan përdoruesin e kyçur
"thirrësi". Në DDD ai bëhet parametri i parë, `actorId: number`, në çdo metodë të `IPhasesFacade` dhe
të `PhaseService`. `PhaseController` e merr nga tokeni JWT, përmes middleware-it të përbashkët të
autentifikimit (C), dhe ia jep fasadës. Emrat e metodave, parametrat e tjerë dhe tipet e kthimit
mbeten si në SAD. Asnjë modul tjetër nuk e thërret `PhasesFacade`, prandaj ky ndryshim nuk prek B, C
ose D.

#### Diagram klase

**Figura 1.2-a: Klasat e modulit A nëpër shtresa dhe varësitë e tyre**

```mermaid
classDiagram
    direction TB

    namespace presentation_phases {
        class PhaseController {
            -facade: IPhasesFacade
            +create(req, res)
            +start(req, res)
            +addReport(req, res)
            +submit(req, res)
            +approve(req, res)
            +requestCorrection(req, res)
            +getDetail(req, res)
            +getOverview(req, res)
        }
    }

    namespace business_phases {
        class IPhasesFacade {
            <<interface>>
            +createPhase(actorId, projectId, name, order, plannedStart, plannedEnd) Phase
            +startPhase(actorId, phaseId) Phase
            +addProgressReport(actorId, phaseId, description, photoIds) ProgressReport
            +submitForApproval(actorId, phaseId) Phase
            +approvePhase(actorId, phaseId, comment?) PhaseReview
            +requestCorrection(actorId, phaseId, comment) PhaseReview
            +getPhaseDetail(actorId, phaseId) PhaseDetail
            +getProjectOverview(actorId, projectId) ProjectOverview
        }
        class PhasesFacade {
            -service: PhaseService
        }
        class PhaseService {
            -phases: PhaseRepository
            -reports: ProgressReportRepository
            -reviews: PhaseReviewRepository
            -projects: IProjectsFacade
            -tasks: ITasksFacade
            -budget: IBudgetFacade
            -bus: EventBus
            +createPhase(...) Phase
            +startPhase(...) Phase
            +addProgressReport(...) ProgressReport
            +submitForApproval(...) Phase
            +approvePhase(...) PhaseReview
            +requestCorrection(...) PhaseReview
            +getPhaseDetail(...) PhaseDetail
            +getProjectOverview(...) ProjectOverview
            -loadPhase(phaseId) Phase
            -canSeeCosts(projectId, actorId) boolean
        }
    }

    namespace data_phases {
        class PhaseRepository {
            +insert(phase) PhaseRecord
            +findById(phaseId) PhaseRecord
            +findByProject(projectId) PhaseRecord[]
            +updateStatus(phaseId, from, to) boolean
            +saveDecision(phaseId, from, to, review) PhaseReviewRecord
        }
        class ProgressReportRepository {
            +insert(report) ProgressReportRecord
            +findByPhase(phaseId) ProgressReportRecord[]
        }
        class PhaseReviewRepository {
            +findByPhase(phaseId) PhaseReviewRecord[]
        }
        class PhaseRecord {
            <<interface>>
        }
        class ProgressReportRecord {
            <<interface>>
        }
        class PhaseReviewRecord {
            <<interface>>
        }
    }

    namespace business_projects {
        class IProjectsFacade {
            <<interface>>
            +assertProjectRole(projectId, userId, roles) void
        }
    }
    namespace business_tasks {
        class ITasksFacade {
            <<interface>>
            +getPhaseTaskSummary(phaseId)
        }
    }
    namespace business_budget {
        class IBudgetFacade {
            <<interface>>
            +getPhaseCostSummary(phaseId) PhaseCostSummary
        }
    }
    namespace business_shared {
        class EventBus {
            <<singleton>>
            +getInstance()$ EventBus
            +publish(event) void
        }
    }

    PhaseController ..> IPhasesFacade : thërret
    IPhasesFacade <|.. PhasesFacade
    PhasesFacade --> PhaseService
    PhaseService --> PhaseRepository
    PhaseService --> ProgressReportRepository
    PhaseService --> PhaseReviewRepository
    PhaseService ..> IProjectsFacade : rolet
    PhaseService ..> ITasksFacade : detyrat
    PhaseService ..> IBudgetFacade : kostot
    PhaseService ..> EventBus : publish
    PhaseRepository ..> PhaseRecord
    PhaseRepository ..> PhaseReviewRecord
    ProgressReportRepository ..> ProgressReportRecord
    PhaseReviewRepository ..> PhaseReviewRecord
```

Në diagram, `_` qëndron në vend të `/` te emrat e paketave (`business_phases` = `business/phases`).
Nga modulet B, C dhe D shfaqen vetëm ndërfaqet dhe metodat që përdor moduli A.

`PhaseRecord`, `ProgressReportRecord` dhe `PhaseReviewRecord` janë rreshtat e tabelave, si objekte të
thjeshta TypeScript. Kanë të njëjtat fusha si `Phase`, `ProgressReport` dhe `PhaseReview` (Figura
1.2-b), por `status` dhe `decision` janë tekst i thjeshtë. Repozitorët punojnë vetëm me këto tipe, që
`data/phases` të mos varet nga `business/phases`. `PhaseService` i kthen ato në objekte domeni.

Faqet React të modulit (lista e fazave, detajet e fazës, formulari i raportit dhe pamja e projektit)
janë në `frontend/src/modules/phases/`. Ato janë komponentë funksionalë, jo klasa, dhe e thërrasin
`PhaseController` përmes klientit të përbashkët të API-së (C). Prandaj nuk shfaqen në diagram.

**Figura 1.2-b: Faza, gjendjet e saj (modeli State) dhe klasat e domenit**

```mermaid
classDiagram
    direction TB

    class Phase {
        +id: number
        +projectId: number
        +name: string
        +order: number
        +plannedStart: string
        +plannedEnd: string
        -state: PhaseState
        +Phase(data, status)
        +getStatus() PhaseStatus
        +start() void
        +submit() void
        +approve() void
        +requestCorrection() void
        +canAddReport() boolean
        -stateFor(status) PhaseState$
    }

    class PhaseState {
        <<abstract>>
        +getStatus() PhaseStatus*
        +start() PhaseState
        +submit() PhaseState
        +approve() PhaseState
        +requestCorrection() PhaseState
        +canAddReport() boolean
    }

    class NotStartedState {
        +getStatus() PhaseStatus
        +start() PhaseState
    }
    class InProgressState {
        +getStatus() PhaseStatus
        +submit() PhaseState
        +canAddReport() boolean
    }
    class AwaitingApprovalState {
        +getStatus() PhaseStatus
        +approve() PhaseState
        +requestCorrection() PhaseState
    }
    class CorrectionRequestedState {
        +getStatus() PhaseStatus
        +submit() PhaseState
        +canAddReport() boolean
    }
    class ApprovedState {
        +getStatus() PhaseStatus
    }

    class PhaseStatus {
        <<enumeration>>
        NOT_STARTED
        IN_PROGRESS
        AWAITING_APPROVAL
        CORRECTION_REQUESTED
        APPROVED
    }

    class InvalidTransitionError

    class ProgressReport {
        +id: number
        +phaseId: number
        +authorId: number
        +description: string
        +photoIds: number[]
        +createdAt: string
    }

    class PhaseReview {
        +id: number
        +phaseId: number
        +decision: ReviewDecision
        +comment: string
        +decidedBy: number
        +decidedAt: string
    }

    class ReviewDecision {
        <<enumeration>>
        APPROVED
        CORRECTION_REQUESTED
    }

    Phase *-- "1" PhaseState : state
    PhaseState <|-- NotStartedState
    PhaseState <|-- InProgressState
    PhaseState <|-- AwaitingApprovalState
    PhaseState <|-- CorrectionRequestedState
    PhaseState <|-- ApprovedState
    PhaseState ..> PhaseStatus
    PhaseState ..> InvalidTransitionError : hedh
    ProgressReport "0..*" --> "1" Phase : phaseId
    PhaseReview "0..*" --> "1" Phase : phaseId
    PhaseReview --> ReviewDecision
```

Metodat e shkruara me *kursiv* janë abstrakte; ato të nënvizuara janë statike. `PhaseReview.comment`
mund të jetë bosh vetëm kur pronari aprovon pa koment.

#### DeSCRIPTR

##### De – Zbërthimi në klasa

| Klasa | Paketa | Lloji |
|---|---|---|
| `PhaseController` | `presentation/phases` | klasë |
| `IPhasesFacade` | `business/phases` | ndërfaqe, kontrata e modulit |
| `PhasesFacade` | `business/phases` | klasë, modeli Facade |
| `PhaseService` | `business/phases` | klasë |
| `Phase` | `business/phases` | klasë domeni, konteksti i modelit State |
| `PhaseState` | `business/phases` | klasë abstrakte, modeli State |
| `NotStartedState`, `InProgressState`, `AwaitingApprovalState`, `CorrectionRequestedState`, `ApprovedState` | `business/phases` | 5 nënklasa të `PhaseState` |
| `PhaseStatus`, `ReviewDecision` | `business/phases` | enum |
| `ProgressReport`, `PhaseReview` | `business/phases` | klasë domeni |
| `PhaseDetail`, `ProjectOverview` | `business/phases` | tip rezultati (interface TypeScript) |
| `InvalidTransitionError` | `business/phases` | klasë gabimi |
| `PhaseRepository`, `ProgressReportRepository`, `PhaseReviewRepository` | `data/phases` | klasë |
| `PhaseRecord`, `ProgressReportRecord`, `PhaseReviewRecord` | `data/phases` | tip të dhënash (interface TypeScript): një rresht tabele |

Çdo klasë ka skedarin e vet, me emrin e klasës (p.sh. `PhaseService.ts`). Skedari `routes.ts` në
`presentation/phases` i lidh rrugët HTTP me metodat e `PhaseController`; ai nuk është klasë.

##### S – Gjendjet

- Gjendja e fazës ruhet në databazë, në kolonën `phases.status`, si njëra nga vlerat e `PhaseStatus`.
- Në memorie, `Phase` e mban gjendjen si objekt `PhaseState`. `PhaseService.loadPhase` e lexon
  `PhaseRecord` nga repozitori dhe krijon `new Phase(record, record.status)`. Konstruktori thërret
  `Phase.stateFor(status)`, që krijon objektin e duhur të gjendjes. Kur faza ruhet,
  `phase.getStatus()` e kthen objektin sërish në vlerë `PhaseStatus`.
- Lidhja vlerë → klasë është te `Phase`, jo te `PhaseState`. Kështu klasa bazë nuk i importon
  nënklasat e veta, dhe importet nuk bëjnë rreth.
- Klasat e tjera nuk kanë gjendje. `PhaseController`, `PhasesFacade`, `PhaseService` dhe repozitorët
  mbajnë vetëm referenca te klasat që përdorin. Asgjë nuk mbahet në memorie nga një kërkesë te
  tjetra: çdo kërkesë e lexon fazën nga databaza.

##### C – Bashkëpunimet

**Figura 1.2-c: Bashkëpunimi i klasave te `submitForApproval`**

```mermaid
sequenceDiagram
    participant Ctl as PhaseController
    participant F as PhasesFacade
    participant S as PhaseService
    participant R as PhaseRepository
    participant P as Phase
    participant D as IProjectsFacade (D)
    participant T as ITasksFacade (C)
    participant Bus as EventBus

    Ctl->>F: submitForApproval(actorId, phaseId)
    F->>S: submitForApproval(actorId, phaseId)
    S->>R: findById(phaseId)
    R-->>S: record (ose null → NotFoundError)
    S->>P: new Phase(record, record.status)
    S->>D: assertProjectRole(phase.projectId, actorId, [COMPANY])
    D-->>S: OK (përndryshe ForbiddenError)
    S->>P: getStatus()
    P-->>S: from
    S->>P: submit()
    Note over P: InProgressState dhe CorrectionRequestedState<br/>kthejnë AwaitingApprovalState.<br/>Gjendjet e tjera hedhin InvalidTransitionError.
    S->>T: getPhaseTaskSummary(phaseId)
    T-->>S: {total, done, open, overdue}
    alt open > 0
        S-->>F: ConflictError (asgjë nuk ruhet)
    else open = 0
        S->>R: updateStatus(phaseId, from, AWAITING_APPROVAL)
        R-->>S: true (false → ConflictError)
        S->>Bus: publish(PhaseSubmitted {phaseId, projectId})
        S-->>F: phase
    end
    F-->>Ctl: phase ose gabimi
```

Rendi i kontrolleve: së pari autorizimi (te D), pastaj gjendja (në memorie, pa thirrje jashtë
modulit), dhe në fund detyrat (thirrje te C). Faza ruhet dhe ngjarja publikohet vetëm kur kalojnë të
gjitha.

Operacionet e tjera ndjekin të njëjtën rrugë, `PhaseController` → `PhasesFacade` → `PhaseService`.
Tabela tregon hapat e `PhaseService` në secilin. "Çdo rol" do të thotë `OWNER`, `COMPANY`,
`ARCHITECT` ose `WORKER`.

| Operacioni | Hapat në `PhaseService` |
|---|---|
| `createPhase` | roli `COMPANY` në `projectId` → kontrolli i emrit dhe i datave → `new Phase(..., NOT_STARTED)` → `PhaseRepository.insert` |
| `startPhase` | `loadPhase` → roli `COMPANY` → `phase.start()` → `PhaseRepository.updateStatus(phaseId, NOT_STARTED, IN_PROGRESS)` |
| `addProgressReport` | `loadPhase` → roli `COMPANY` → `phase.canAddReport()`, përndryshe `InvalidTransitionError` → kontrolli i fotove (shih **I**) → `ProgressReportRepository.insert` |
| `submitForApproval` | Figura 1.2-c |
| `approvePhase` | `loadPhase` → roli `OWNER` → `phase.approve()` → `PhaseRepository.saveDecision(phaseId, AWAITING_APPROVAL, APPROVED, vendimi)` → `publish(PhaseApproved {phaseId, projectId, ownerId})`, ku `ownerId` = `actorId` |
| `requestCorrection` | `loadPhase` → roli `OWNER` → komenti nuk është bosh → `phase.requestCorrection()` → `PhaseRepository.saveDecision(phaseId, AWAITING_APPROVAL, CORRECTION_REQUESTED, vendimi)` → `publish(CorrectionRequested {phaseId, projectId, comment})` |
| `getPhaseDetail` | `loadPhase` → çdo rol → raportet, vendimet dhe `ITasksFacade.getPhaseTaskSummary` → `IBudgetFacade.getPhaseCostSummary` vetëm nëse `canSeeCosts` kthen `true` |
| `getProjectOverview` | çdo rol në `projectId` → `PhaseRepository.findByProject` → për çdo fazë `getPhaseTaskSummary`, dhe `getPhaseCostSummary` vetëm nëse `canSeeCosts` kthen `true` |

##### R – Përgjegjësitë

| Klasa | Çka di | Çka bën |
|---|---|---|
| `PhaseController` | fasadën `IPhasesFacade` | Merr kërkesën HTTP, e kontrollon formën e të dhënave me `zod`, merr `actorId` nga tokeni, thërret fasadën dhe kthen JSON me kodin HTTP përkatës. Nuk ka rregulla biznesi. |
| `PhasesFacade` | `PhaseService` | Dera e vetme e modulit: zbaton `IPhasesFacade` dhe çdo thirrje ia jep `PhaseService`. Kush e përdor modulin njeh vetëm ndërfaqen. |
| `PhaseService` | 3 repozitorët, fasadat e B, C dhe D, `EventBus` | Zbaton rregullat e SAD §4.3: kontrollon rolin, i kërkon fazës kalimin, kontrollon 0 detyra të hapura, ruan përmes repozitorëve, publikon ngjarjet dhe mbledh detajet nga B dhe C. I kthen rreshtat (`*Record`) në objekte domeni dhe hedh `ConflictError` kur repozitori tregon se gjendja ndryshoi ndërkohë. Me `canSeeCosts` vendos kush i sheh kostot. |
| `Phase` | të dhënat e fazës dhe objektin e gjendjes | Çdo kalim ia jep objektit të gjendjes dhe ruan gjendjen e re që ai kthen. Nuk ka `setStatus()` publik. |
| `PhaseState` dhe 5 nënklasat | vetëm vlerën e vet `PhaseStatus` | Secila nënklasë zbaton vetëm kalimet që lejohen nga ajo gjendje. Kalimet e tjera i trashëgon nga `PhaseState`, ku ato hedhin `InvalidTransitionError`. |
| `ProgressReport` | fazën, autorin, përshkrimin, fotot dhe kohën | Mban të dhënat e një raporti progresi. |
| `PhaseReview` | fazën, vendimin, komentin, kush vendosi dhe kur | Mban një vendim të pronarit. Nuk ndryshohet pas krijimit. |
| `PhaseRepository` | tabelat `phases` dhe `phase_reviews` | SQL për fazat; punon vetëm me `PhaseRecord` dhe `PhaseReviewRecord`. `findById` kthen `null` kur faza nuk ekziston. `updateStatus` e ndryshon gjendjen vetëm nëse në databazë është ende `from`, dhe kthen `true` ose `false`. `saveDecision` e ruan gjendjen e re dhe vendimin në një transaksion, me të njëjtin kusht; kthen vendimin e ruajtur, ose `null` nëse gjendja nuk ishte më `from`. |
| `ProgressReportRepository` | tabelat `progress_reports` dhe `progress_report_photos` | Ruan raportin dhe lidhjet me fotot në një transaksion; lexon raportet e një faze. |
| `PhaseReviewRepository` | tabelën `phase_reviews` | Lexon historinë e vendimeve të një faze, nga më i riu. Nuk ka metodë për ndryshim ose fshirje. |
| `PhaseRecord`, `ProgressReportRecord`, `PhaseReviewRecord` | fushat e një rreshti tabele | Nuk bëjnë asgjë; vetëm bartin të dhënat mes repozitorëve dhe `PhaseService`. |

`PhaseService.loadPhase(phaseId)` thërret `PhaseRepository.findById`, hedh `NotFoundError` kur
kthehet `null`, dhe përndryshe kthen `new Phase(record, record.status)`.

Pse të njëjtat fusha dy herë (`PhaseRecord` dhe `Phase`)? Sepse çdo shtresë njeh vetëm shtresën poshtë
saj. Repozitori nuk mund të kthejë `Phase`, sepse atëherë `data/phases` do të varej nga
`business/phases`. `PhaseController` merr vetëm objekte domeni, sepse prezantimi nuk e njeh shtresën e
të dhënave.

##### I – Ndërfaqet

**Ndërfaqja e ofruar: `IPhasesFacade`.** Tetë metodat janë në Figurën 1.2-a. Para-kushtet dhe
pas-kushtet janë në SAD §4.3 (I) dhe, të detajuara për `PhaseService`, në §2.2.

**Rrugët HTTP të `PhaseController`.** Të gjitha kërkojnë tokenin JWT; pa të, middleware-i i
autentifikimit kthen 401.

| Metoda | HTTP | Rruga | Trupi i kërkesës | Thërret | Përgjigjja |
|---|---|---|---|---|---|
| `create` | POST | `/api/phases` | `projectId, name, order, plannedStart, plannedEnd` | `createPhase` | 201 + `Phase` |
| `start` | POST | `/api/phases/:phaseId/start` | — | `startPhase` | 200 + `Phase` |
| `addReport` | POST | `/api/phases/:phaseId/reports` | `description, photoIds` | `addProgressReport` | 201 + `ProgressReport` |
| `submit` | POST | `/api/phases/:phaseId/submit` | — | `submitForApproval` | 200 + `Phase` |
| `approve` | POST | `/api/phases/:phaseId/approve` | `comment` (opsional) | `approvePhase` | 201 + `PhaseReview` |
| `requestCorrection` | POST | `/api/phases/:phaseId/request-correction` | `comment` | `requestCorrection` | 201 + `PhaseReview` |
| `getDetail` | GET | `/api/phases/:phaseId` | — | `getPhaseDetail` | 200 + `PhaseDetail` |
| `getOverview` | GET | `/api/phases?projectId=:projectId` | — | `getProjectOverview` | 200 + `ProjectOverview` |

Në JSON, `Phase` kthehet me fushën `status` (vlerë e `PhaseStatus`), jo me objektin e gjendjes.

**Tipet e rezultatit:**

```ts
interface PhaseDetail {
  phase: Phase;
  reports: ProgressReport[];      // me photoIds
  reviews: PhaseReview[];         // historia e vendimeve, nga më i riu
  tasks: { total: number; done: number; open: number; overdue: number };  // nga C
  costs: PhaseCostSummary | null; // nga B; null për arkitektin dhe punëtorin
}

interface ProjectOverview {
  projectId: number;
  phases: Array<{                 // sipas renditjes (order)
    phase: Phase;
    tasks: { total: number; done: number; open: number; overdue: number };
    costs: PhaseCostSummary | null;
  }>;
}
```

**Gabimet.** Klasat e gabimeve janë në `business/shared`, pjesë e skeletit të `backend/` (A).
Trajtuesi i përbashkët i gabimeve i kthen në kodin HTTP përkatës.

| Gabimi | Kur | HTTP |
|---|---|---|
| `ValidationError` | të dhënat nuk vlejnë: emër bosh, `plannedStart` pas `plannedEnd`, koment bosh te korrigjimi | 400 |
| `ForbiddenError` | `assertProjectRole` e refuzon thirrësin | 403 |
| `NotFoundError` | faza nuk ekziston | 404 |
| `ConflictError` | faza ka detyra të hapura, ose gjendja u ndryshua nga një kërkesë tjetër ndërkohë | 409 |
| `InvalidTransitionError` (zgjeron `ConflictError`) | veprimi nuk lejohet në gjendjen aktuale të fazës | 409 |

**Ndërfaqet e kërkuara:**

| Ndërfaqja | Metoda | Nga | Ku e përdor `PhaseService` |
|---|---|---|---|
| `IProjectsFacade` | `assertProjectRole(projectId, userId, roles): void` | D | Para çdo operacioni, dhe te `canSeeCosts` |
| `ITasksFacade` | `getPhaseTaskSummary(phaseId): { total, done, open, overdue }` | C | Te `submitForApproval` (kërkon `open = 0`), te detajet dhe te pamja e projektit |
| `IBudgetFacade` | `getPhaseCostSummary(phaseId): PhaseCostSummary` | B | Te detajet dhe te pamja e projektit, vetëm kur `canSeeCosts` kthen `true` |
| `EventBus` | `getInstance()`, `publish(event)` | e përbashkët (A, §4.5) | Publikon `PhaseSubmitted`, `PhaseApproved` dhe `CorrectionRequested` |
| Kontrolli i fotove | kontrollon që `photoIds` janë foto të ngarkuara në këtë projekt | e përbashkët (B) | Te `addProgressReport`. **Pikë e hapur:** SAD-i nuk e përcakton ende këtë metodë; emri i saj caktohet bashkë me B para 13 dhjetorit. |

`canSeeCosts(projectId, actorId)` thërret `assertProjectRole(projectId, actorId, [OWNER, COMPANY])`.
Kthen `true` nëse thirrja kalon dhe `false` nëse hidhet `ForbiddenError`. Kështu A nuk ka nevojë për
metodë të re nga D, dhe B pyetet për kostot vetëm pasi A e ka kontrolluar rolin.

##### P – Vetitë

| Vetia | Si e garantojnë klasat |
|---|---|
| **Faza nuk del jashtë kalimeve** | Gjendjen e radhës e vendos vetëm objekti `PhaseState`. `Phase` nuk ka `setStatus()` publik, dhe `PhaseService` nuk e shkruan kurrë gjendjen me dorë. |
| **Vendimi dhe gjendja ruhen bashkë** | `PhaseRepository.saveDecision` bën `UPDATE phases` dhe `INSERT INTO phase_reviews` në një transaksion: ose ruhen të dyja, ose asnjëra. Metoda është në `data/phases` sepse shtresa e biznesit nuk e prek lidhjen me databazën. |
| **Dy kërkesa njëkohësisht** | `updateStatus` dhe `saveDecision` e ndryshojnë rreshtin vetëm `WHERE id = ? AND status = from`. Nëse pronari shtyp "Aprovo" dy herë, kalon vetëm kërkesa e parë. Për të dytën repozitori kthen `false` ose `null`, dhe `PhaseService` hedh `ConflictError`. |
| **Ngjarja pas ruajtjes** | `EventBus.publish` thirret vetëm pasi repozitori kthehet me sukses. Nëse ruajtja dështon, nuk publikohet asgjë. |
| **Vendimet nuk ndryshohen** | Asnjë klasë nuk ka metodë që ndryshon ose fshin rreshta në `phase_reviews`. |
| **Varësi vetëm nga ndërfaqet** | `PhaseService` i merr repozitorët, `IProjectsFacade`, `ITasksFacade`, `IBudgetFacade` dhe `EventBus` në konstruktor. Deri sa B dhe C të jenë gati, aty vendosen stub-e; në testet me Vitest, objekte të rreme. |
| **Kostot vetëm për pronarin dhe kompaninë** | E vendos `PhaseService.canSeeCosts`. Për rolet e tjera `costs` është `null`, dhe B nuk thirret fare. |

##### T – Kalimet

Çdo qelizë tregon çka kthen metoda në atë klasë gjendjeje. ✗ do të thotë që klasa nuk e mbishkruan
metodën: përdoret versioni i `PhaseState`, që hedh `InvalidTransitionError` (HTTP 409).

| Klasa e gjendjes | `start()` | `submit()` | `approve()` | `requestCorrection()` | `canAddReport()` |
|---|---|---|---|---|---|
| `NotStartedState` | `InProgressState` | ✗ | ✗ | ✗ | `false` |
| `InProgressState` | ✗ | `AwaitingApprovalState` | ✗ | ✗ | `true` |
| `AwaitingApprovalState` | ✗ | ✗ | `ApprovedState` | `CorrectionRequestedState` | `false` |
| `CorrectionRequestedState` | ✗ | `AwaitingApprovalState` | ✗ | ✗ | `true` |
| `ApprovedState` | ✗ | ✗ | ✗ | ✗ | `false` |

Tabela përputhet me kalimet e SAD §4.3 (T) dhe me rregullin që raportet shtohen vetëm në
`IN_PROGRESS` dhe `CORRECTION_REQUESTED`. Klasat e gjendjes kontrollojnë vetëm nëse kalimi lejohet nga
gjendja aktuale. Kushtet e tjera (roli, 0 detyra të hapura, komenti jo bosh) i kontrollon
`PhaseService`, sepse ato kërkojnë thirrje te modulet e tjera.

Në nivel klase, skenari A-3 (nënshkrimi i arkitektit, `AWAITING_ARCHITECT`) kërkon këto ndryshime:
- klasën e re `AwaitingArchitectState`, vlerën e re në `PhaseStatus` dhe një rresht në
  `Phase.stateFor`;
- metodën e re `architectSign()` te `PhaseState` (si ✗), te `AwaitingArchitectState` (kthen
  `AwaitingApprovalState`) dhe te `Phase`;
- `submit()` te `InProgressState` dhe `CorrectionRequestedState` kthen `AwaitingArchitectState`;
- një operacion të ri në `PhaseService`, `IPhasesFacade` dhe `PhaseController`.

Klasat e tjera të gjendjeve, repozitorët dhe modulet B, C e D nuk ndryshojnë.

##### R – Marrëdhëniet

- **Realizimi:** `PhasesFacade` zbaton `IPhasesFacade`.
- **Trashëgimia:** 5 klasat e gjendjes zgjerojnë `PhaseState`; `InvalidTransitionError` zgjeron
  `ConflictError`.
- **Kompozimi:** çdo `Phase` ka saktësisht një `PhaseState`, që krijohet dhe zhduket bashkë me të.
- **Asociacioni:** `ProgressReport` dhe `PhaseReview` lidhen me një `Phase` përmes `phaseId` (1 me
  0..*, si në modelin konceptual). `Photo` dhe `User` shfaqen vetëm si identifikues (`photoIds`,
  `authorId`, `decidedBy`), sepse u përkasin pjesëve të tjera.
- **Varësitë:**
  - `PhaseController` → `IPhasesFacade`;
  - `PhasesFacade` → `PhaseService`;
  - `PhaseService` → 3 repozitorët dhe tipet `*Record`, `IProjectsFacade`, `ITasksFacade`,
    `IBudgetFacade` dhe `EventBus`;
  - repozitorët → tipet `*Record` dhe `Database` (`data/shared`, B).
- **Rregulli i shtresave:** asnjë varësi nuk shkon lart dhe asnjë nuk e kapërcen një shtresë.
  `data/phases` importon vetëm nga `data/shared`. `business/phases` nuk importon asgjë nga
  `data/shared`, prandaj transaksioni ndodh brenda `data/phases`.

### 1.3 Moduli B: Buxheti & Shpenzimet
<!-- Owner: B -->

#### Diagram klase
#### DeSCRIPTR

### 1.4 Moduli C: Detyrat & Afatet
<!-- Owner: C -->

#### Diagram klase
#### DeSCRIPTR

## 2. Niveli i ulët

### 2.1 Lista e paketave
<!-- Owner: A. Every package of the whole system. It must match the repository folders, including projects. -->

### 2.2 Specifikimet e operacioneve (op-specs)
<!-- At least one class per module. One row per operation. -->

#### PhaseService
<!-- Owner: A -->

| Operacioni | Sintaksa | Para-kusht | Pas-kusht |
|---|---|---|---|
| | | | |

#### ProjectService
<!-- Owner: D -->

| Operacioni | Sintaksa | Para-kusht | Pas-kusht |
|---|---|---|---|
| | | | |

#### BudgetService
<!-- Owner: B -->

| Operacioni | Sintaksa | Para-kusht | Pas-kusht |
|---|---|---|---|
| | | | |

#### TaskService
<!-- Owner: C -->

| Operacioni | Sintaksa | Para-kusht | Pas-kusht |
|---|---|---|---|
| | | | |

## 3. Hartimi ndërmjet modeleve
<!-- Owner: B -->

### 3.1 Nga modeli konceptual te klasat

### 3.2 Nga modulet e SAD te paketat

## 4. Modelet e projektimit (design patterns)
<!-- Where each pattern appears in the design and in the code. -->

### 4.1 Facade: ProjectsFacade
<!-- Owner: D -->

### 4.2 Facade: PhasesFacade
<!-- Owner: A -->

### 4.3 Facade: BudgetFacade
<!-- Owner: B -->

### 4.4 Facade: TasksFacade
<!-- Owner: C -->

### 4.5 Observer dhe Singleton (EventBus)
<!-- Owner: A -->

### 4.6 State: cikli i jetës së fazës
<!-- Owner: A -->

### 4.7 Strategy: paralajmërimet e buxhetit
<!-- Owner: B -->

### 4.8 Factory: detyrat
<!-- Owner: C -->

## 5. Arsyetimi i dizajnit të detajuar
<!-- Owner: C -->

## 6. Fjalori
<!-- Owner: A. Albanian term · English term · meaning. -->
