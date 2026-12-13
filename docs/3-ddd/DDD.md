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

**Figura 1.1-a: Klasat e modulit D nëpër shtresa dhe varësitë e tyre**

```mermaid
classDiagram
    direction TB

    namespace presentation_projects {
        class ProjectController {
            -facade: IProjectsFacade
            +create(req, res)
            +invite(req, res)
            +accept(req, res)
            +revoke(req, res)
            +remove(req, res)
            +listMyProjects(req, res)
            +listMyInvitations(req, res)
            +listMembers(req, res)
        }
    }

    namespace business_projects {
        class IProjectsFacade {
            <<interface>>
            +createProject(name, address, municipality, plannedEndDate) Project
            +inviteMember(projectId, email, role) Invitation
            +acceptInvitation(invitationId) ProjectMember
            +revokeInvitation(invitationId) void
            +removeMember(projectId, memberId) void
            +listMyProjects(userId) Project[]
            +listMyInvitations(userId) Invitation[]
            +listProjectMembers(projectId) ProjectMember[]
            +assertProjectRole(projectId, userId, roles) void
        }
        class ProjectsFacade {
            -service: ProjectService
        }
        class ProjectService {
            -projects: ProjectRepository
            -members: ProjectMemberRepository
            -invitations: InvitationRepository
            -auth: AuthService
            -bus: EventBus
            +createProject(...)
            +inviteMember(...)
            +acceptInvitation(...)
            +revokeInvitation(...)
            +removeMember(...)
            +listMyProjects(...)
            +listMyInvitations(...)
            +listProjectMembers(...)
            +assertProjectRole(...)
            -currentUserId() number
            -assertOwner(projectId, userId) void
        }
        class Project {
            +id: number
            +name: string
            +address: string
            +municipality: string
            +startDate: string
            +plannedEndDate: string
        }
        class ProjectMember {
            +id: number
            +projectId: number
            +userId: number
            +role: ProjectRole
            +status: MembershipStatus
            +joinedAt: string
        }
        class Invitation {
            +id: number
            +projectId: number
            +inviteeId: number
            +role: ProjectRole
            +status: InvitationStatus
            +createdAt: string
            +acceptedAt: string?
        }
        class ProjectRole {
            <<enumeration>>
            OWNER
            COMPANY
            ARCHITECT
            WORKER
        }
        class MembershipStatus {
            <<enumeration>>
            ACTIVE
            REMOVED
        }
        class InvitationStatus {
            <<enumeration>>
            INVITED
            REVOKED
        }
    }

    namespace data_projects {
        class ProjectRepository {
            +insert(project) ProjectRecord
            +findById(projectId) ProjectRecord
            +findByUser(userId) ProjectRecord[]
        }
        class ProjectMemberRepository {
            +insert(member) ProjectMemberRecord
            +findByProject(projectId) ProjectMemberRecord[]
            +findActiveByUserAndProject(projectId, userId) ProjectMemberRecord
            +updateStatus(memberId, from, to) boolean
        }
        class InvitationRepository {
            +insert(invitation) InvitationRecord
            +findById(invitationId) InvitationRecord
            +findByInvitee(userId) InvitationRecord[]
            +updateStatus(invitationId, from, to) boolean
            +markAccepted(invitationId) boolean
        }
        class ProjectRecord {
            <<interface>>
        }
        class ProjectMemberRecord {
            <<interface>>
        }
        class InvitationRecord {
            <<interface>>
        }
    }

    namespace business_shared {
        class AuthService {
            <<shared>>
            +getCurrentUserId() number
        }
        class EventBus {
            <<singleton>>
            +publish(event) void
            +subscribe(eventType, handler) void
        }
        class NotificationService {
            <<shared>>
            +handle(event) void
        }
    }

    ProjectController ..> IProjectsFacade : thërret
    IProjectsFacade <|.. ProjectsFacade
    ProjectsFacade --> ProjectService : delegon
    ProjectService --> ProjectRepository
    ProjectService --> ProjectMemberRepository
    ProjectService --> InvitationRepository
    ProjectService ..> AuthService : merr përdoruesin e kyçur
    ProjectService ..> EventBus : publikon ngjarje
    EventBus ..> NotificationService : dërgon ngjarjet
    ProjectRepository ..> ProjectRecord
    ProjectMemberRepository ..> ProjectMemberRecord
    InvitationRepository ..> InvitationRecord
    Project "1" --> "0..*" ProjectMember : ka
    Project "1" --> "0..*" Invitation : ka
    ProjectMember --> ProjectRole
    ProjectMember --> MembershipStatus
    Invitation --> ProjectRole
    Invitation --> InvitationStatus
```

`IProjectsFacade` ruan të njëjtën sintaksë si SAD §4.2. `ProjectController` nuk merr `actorId` si
parametër të fasadës; për veprimet që kërkojnë përdoruesin e kyçur, `ProjectService` e merr atë nga
`AuthService.getCurrentUserId()`. `ProjectMemberRepository` ruan gjendjen `ACTIVE` ose `REMOVED`,
ndërsa `InvitationRepository` ruan ftesën `INVITED` ose `REVOKED`; pranimi krijon anëtarësinë
`ACTIVE` dhe shënon ftesën si të pranuar.

#### DeSCRIPTR

| Pjesa | Përshkrimi i modulit D |
|---|---|
| **S – Gjendjet** | `ProjectMember.status` është `ACTIVE` ose `REMOVED`; `Invitation.status` është `INVITED` ose `REVOKED`. Krijimi i projektit bën krijuesin `OWNER/ACTIVE`; pranimi i ftesës krijon anëtarësinë `ACTIVE`, ndërsa largimi e kalon në `REMOVED`. |
| **C – Bashkëpunimet** | `ProjectController` thërret vetëm `IProjectsFacade`; `ProjectsFacade` delegon te `ProjectService`. Shërbimi përdor tre repozitorët, merr përdoruesin e kyçur nga `AuthService`, publikon ngjarje përmes `EventBus` dhe i lë njoftimet te `NotificationService`. |
| **R – Përgjegjësitë** | Krijon projektin; fton përdorues ekzistues; pranon ose tërheq ftesa; largon anëtarë; liston projektet, ftesat dhe anëtarët; kontrollon rolet për A, B dhe C. |
| **I – Ndërfaqja** | `IProjectsFacade` ekspozon nëntë operacionet e SAD §4.2. `assertProjectRole(projectId, userId, roles)` është kontrata e përdorur nga modulet e tjera. |
| **P – Vetitë** | Vetëm pronari aktiv fton, tërheq ftesa ose largon anëtarë. Roli `OWNER` nuk jepet përmes ftesës dhe pronari nuk mund të largohet. Qasje jep vetëm anëtarësia `ACTIVE` me rolin e kërkuar; roli është i kufizuar në projektin përkatës. |
| **T – Kalimet** | `createProject` krijon `OWNER/ACTIVE`; `inviteMember` krijon `INVITED`; `acceptInvitation` krijon `ACTIVE`; `revokeInvitation` kalon `INVITED → REVOKED`; `removeMember` kalon `ACTIVE → REMOVED`. Kalimet që nuk janë në tabelë refuzohen. |
| **R – Marrëdhëniet** | `Project` ka anëtarësitë dhe ftesat e veta. `ProjectMember` dhe `Invitation` ruajnë `userId`, `projectId`, rolin dhe gjendjen; `User` është koncept i përbashkët dhe D nuk menaxhon autentifikimin. Modulet A, B dhe C thërrasin vetëm `assertProjectRole`; D nuk thërret modulet e tyre. |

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

Ky seksion e merr modulin B nga SAD §4.4 dhe e zbërthen në klasa për tri shtresat:
`presentation/budget`, `business/budget` dhe `data/budget`. `BudgetFacade` zbaton `IBudgetFacade`;
A e përdor atë vetëm për `getPhaseCostSummary()`. Shumat ruhen si numra të plotë cent euro
(`amountCents`), ndërsa `spent`, `remaining` dhe treguesi i buxhetit llogariten kur nevojiten.
Identifikuesit janë `number`, datat kalojnë si vargje ISO, dhe metodat e biznesit e të të dhënave
janë asinkrone (`async`) e kthejnë `Promise<T>`; diagrami dhe op-spec-et tregojnë vetëm tipin `T`.

#### Diagram klase

**Figura 1.3-a: Klasat e modulit B nëpër shtresa dhe varësitë e tyre**

```mermaid
classDiagram
    direction TB

    namespace presentation_budget {
        class BudgetController {
            -facade: IBudgetFacade
            +setPhaseBudget(req, res)
            +getPhaseCostSummary(req, res)
            +getProjectBudgetSummary(req, res)
        }
        class ExpenseController {
            -facade: IBudgetFacade
            +record(req, res)
            +list(req, res)
            +confirm(req, res)
            +dispute(req, res)
            +correct(req, res)
        }
    }

    namespace business_budget {
        class IBudgetFacade {
            <<interface>>
            +setPhaseBudget(phaseId, amountCents) PhaseBudget
            +recordExpense(phaseId, amountCents, category, date, description, invoiceId?) Expense
            +confirmExpense(expenseId) Expense
            +disputeExpense(expenseId, reason) Expense
            +correctExpense(expenseId, amountCents, category, date, description, invoiceId?) Expense
            +listExpenses(projectId) Expense[]
            +getPhaseCostSummary(phaseId) PhaseCostSummary
            +getProjectBudgetSummary(projectId) ProjectBudgetSummary
        }
        class BudgetFacade {
            -service: BudgetService
        }
        class BudgetService {
            -expenses: ExpenseRepository
            -budgets: BudgetRepository
            -projects: IProjectsFacade
            -alerts: BudgetAlertStrategy
            -bus: EventBus
            +setPhaseBudget(...)
            +recordExpense(...)
            +confirmExpense(...)
            +disputeExpense(...)
            +correctExpense(...)
            +listExpenses(...)
            +getPhaseCostSummary(...)
            +getProjectBudgetSummary(...)
            +closePhaseBudget(phaseId)
            -checkThresholds(phaseId)
        }
        class BudgetAlertStrategy {
            <<interface>>
            +findCrossedThresholds(previousSpent, currentSpent, planned) number[]
        }
        class PercentageAlertStrategy {
            +findCrossedThresholds(previousSpent, currentSpent, planned) number[]
        }
        class PhaseApprovedHandler {
            -service: BudgetService
            +handle(event)
        }
        class PhaseBudget {
            +id: number
            +phaseId: number
            +plannedAmountCents: number
            +status: BudgetStatus
        }
        class Expense {
            +id: number
            +phaseId: number
            +amountCents: number
            +category: string
            +date: string
            +description: string
            +status: ExpenseStatus
            +disputeReason: string?
            +invoiceId: number?
        }
        class PhaseCostSummary {
            +planned: number
            +spent: number
            +remaining: number
            +status: BudgetIndicator
        }
        class ProjectBudgetSummary
    }

    namespace data_budget {
        class BudgetRepository {
            +insert(budget) PhaseBudgetRecord
            +findByPhase(phaseId) PhaseBudgetRecord
            +updateAmount(phaseId, amountCents) PhaseBudgetRecord
            +close(phaseId) boolean
        }
        class ExpenseRepository {
            +insert(expense) ExpenseRecord
            +findById(expenseId) ExpenseRecord
            +findByProject(projectId) ExpenseRecord[]
            +findByPhase(phaseId) ExpenseRecord[]
            +update(expense) ExpenseRecord
            +sumByPhase(phaseId) number
        }
        class PhaseBudgetRecord {
            <<interface>>
        }
        class ExpenseRecord {
            <<interface>>
        }
    }

    namespace business_projects {
        class IProjectsFacade {
            <<interface>>
            +assertProjectRole(projectId, userId, roles) void
        }
    }
    namespace business_shared {
        class EventBus {
            <<singleton>>
            +publish(event) void
            +subscribe(eventType, handler) void
        }
        class FileStorage {
            <<shared>>
        }
    }

    BudgetController --> IBudgetFacade : thërret
    ExpenseController --> IBudgetFacade : thërret
    IBudgetFacade <|.. BudgetFacade
    BudgetFacade --> BudgetService : delegon
    BudgetService --> ExpenseRepository : ruan dhe lexon
    BudgetService --> BudgetRepository : ruan dhe lexon
    BudgetService --> BudgetAlertStrategy : llogarit pragjet
    BudgetAlertStrategy <|.. PercentageAlertStrategy
    BudgetService ..> IProjectsFacade : kontrollon rolet
    BudgetService ..> EventBus : publikon ngjarje
    EventBus ..> PhaseApprovedHandler : dërgon PhaseApproved
    PhaseApprovedHandler --> BudgetService : kërkon mbylljen
    Expense ..> FileStorage : invoiceId
    ExpenseRepository ..> ExpenseRecord : lexon dhe ruan
    BudgetRepository ..> PhaseBudgetRecord : lexon dhe ruan
    Expense "0..*" --> "1" PhaseBudget : phaseId
```

`Expense.invoiceId` është identifikues i një dokumenti të ngarkuar përmes `FileStorage`; B ruan
vetëm lidhjen dhe nuk menaxhon skedarin. Strategjia krahason totalin para dhe pas ndryshimit dhe
sinjalizon vetëm kur kalohet pragu 80% ose 100% i planit. Treguesi
`WITHIN_BUDGET`, `NEAR_LIMIT` ose `OVER_BUDGET` llogaritet veçmas nga totali aktual.

#### DeSCRIPTR

| Pjesa | Përshkrimi i modulit B |
|---|---|
| **S – Gjendjet** | `Expense.status` është `RECORDED`, `CONFIRMED` ose `DISPUTED`. `PhaseBudget.status` është `OPEN` ose `CLOSED`. Treguesi `WITHIN_BUDGET`, `NEAR_LIMIT` ose `OVER_BUDGET` llogaritet nga shpenzimi kundrejt planit; nuk është gjendje e ruajtur. |
| **C – Bashkëpunimet** | `BudgetController` dhe `ExpenseController` thërrasin `IBudgetFacade`; `BudgetFacade` delegon te `BudgetService`. Shërbimi përdor dy repozitorët, `IProjectsFacade` për rolet, `BudgetAlertStrategy` për pragjet dhe `EventBus` për ngjarjet. `PhaseApprovedHandler` reagon ndaj `PhaseApproved` dhe mbyll buxhetin. Faturat lidhen përmes `FileStorage`. |
| **R – Përgjegjësitë** | Cakton buxhetin e fazës; regjistron, liston, konfirmon, kundërshton dhe korrigjon shpenzimet; llogarit përmbledhjet e kostos dhe të projektit; publikon `ExpenseRecorded`, `ExpenseDisputed` dhe `BudgetThresholdReached`; mbyll buxhetin kur aprovohet faza. |
| **I – Ndërfaqja** | `IBudgetFacade` ekspozon tetë operacionet e SAD §4.4: `setPhaseBudget`, `recordExpense`, `confirmExpense`, `disputeExpense`, `correctExpense`, `listExpenses`, `getPhaseCostSummary` dhe `getProjectBudgetSummary`. `PhaseApprovedHandler.handle(event)` është trajtim i brendshëm i ngjarjes, jo metodë e fasadës. |
| **P – Vetitë** | Vetëm pronari cakton planin dhe shqyrton shpenzimet; vetëm kompania regjistron dhe korrigjon shpenzime. Çdo kërkesë kontrollon rolin përmes `IProjectsFacade`. Shumat janë cent euro; `spent` është shuma e shpenzimeve dhe `remaining = planned - spent`. Shpenzimi kërkon shumë pozitive dhe buxheti duhet të jetë `OPEN`; fatura, nëse jepet, duhet të jetë ngarkuar. Kostot nuk u shfaqen punëtorëve. |
| **T – Kalimet** | `recordExpense` krijon `RECORDED`; `confirmExpense` kalon `RECORDED → CONFIRMED`; `disputeExpense` kalon `RECORDED → DISPUTED`; `correctExpense` kalon `DISPUTED → RECORDED` dhe e përditëson shpenzimin. Buxheti kalon `OPEN → CLOSED` pas `PhaseApproved`. Kalimet e tjera refuzohen; `CLOSED` nuk rihapet në këtë version. |
| **R – Marrëdhëniet** | `Expense` lidhet me një `PhaseBudget` përmes `phaseId`; `invoiceId` referon një `Document` të menaxhuar nga shërbimi i përbashkët. B thërret D vetëm përmes `ProjectsFacade`, merr ngjarjen e A-së përmes `EventBus` dhe i ofron A-së `getPhaseCostSummary()` përmes `IBudgetFacade`. Klasat ndjekin paketat `presentation/budget`, `business/budget` dhe `data/budget`. |

**Pika për bashkërendim para kodimit:** `PhaseApproved` duhet të përmbajë `phaseId` që
`PhaseApprovedHandler` të mbyllë buxhetin përkatës. Fushat e ngjarjes duhet të përputhen me
katalogun e ngjarjeve në SAD dhe kontratën e përbashkët të `EventBus`. Po ashtu, kontrata e
`IBudgetFacade` në SAD nuk përcjell `userId`, megjithëse kontrolli i roleve përmes
`ProjectsFacade.assertProjectRole()` e kërkon; kjo duhet dakorduar përpara se të fiksohet ndërfaqja.

### 1.4 Moduli C: Detyrat & Afatet
<!-- Owner: C -->

#### Diagram klase

```mermaid
classDiagram
    class TaskController {
        +createTask(request)
        +assignTask(request, taskId)
        +updateStatus(request, taskId)
        +getMyTasks(request)
        +getPhaseTasks(request, phaseId)
    }
    class TasksFacade {
        <<facade>>
        +createTask(phaseId, title, description, deadline, assigneeId)
        +assignTask(taskId, workerId)
        +updateStatus(taskId, status, photoIds)
        +getMyTasks(workerId)
        +getPhaseTaskSummary(phaseId)
        +getPhaseTasks(phaseId)
    }
    class TaskService {
        +createTask(phaseId, title, description, deadline, assigneeId)
        +assignTask(taskId, workerId)
        +updateStatus(taskId, status, photoIds)
        +getMyTasks(workerId)
        +getPhaseTaskSummary(phaseId)
        +getPhaseTasks(phaseId)
        +createCorrectionTask(event)
    }
    class TaskFactory {
        <<factory>>
        +createNormalTask(phaseId, title, description, deadline, assigneeId)
        +createCorrectionTask(event)
    }
    class Task {
        +id
        +phaseId
        +title
        +description
        +deadline
        +status
        +type
        +assigneeId
        +correctionComment
        +isOverdue(now)
    }
    class TaskRepository {
        +save(task)
        +findById(taskId)
        +findByAssignee(workerId)
        +findByPhase(phaseId)
        +update(task)
        +markPhaseApproved(phaseId)
        +isPhaseApproved(phaseId)
    }
    class CorrectionRequestedHandler {
        +handle(event)
    }
    class PhaseApprovedHandler {
        +handle(event)
    }
    class ProjectsFacade {
        <<shared, owned by D>>
        +assertProjectRole(projectId, userId, roles)
    }
    class FileStorage {
        <<shared, owned by B>>
    }
    class EventBus {
        <<shared, owned by A>>
        +publish(event)
        +subscribe(eventType, handler)
    }
    class Photo {
        <<owned by C, Document subtype>>
        +id
        +fileName
        +uploadedAt
    }
    class Document {
        <<shared abstract concept>>
        +id
        +fileName
        +uploadedAt
        +category
    }

    TaskController --> TasksFacade : calls
    TasksFacade --> TaskService : delegates
    TaskService --> TaskRepository : stores and reads
    TaskService --> TaskFactory : creates tasks
    TaskService ..> ProjectsFacade : checks project roles
    TaskService ..> FileStorage : references uploaded photos
    TaskService ..> EventBus : publishes task events
    EventBus ..> CorrectionRequestedHandler : dispatches
    EventBus ..> PhaseApprovedHandler : dispatches
    CorrectionRequestedHandler --> TaskService : requests correction task
    PhaseApprovedHandler --> TaskRepository : records phase closure
    Task "1" --> "0..*" Photo : evidence via photoIds
    Document <|-- Photo
    TaskRepository ..> Task : persists
```

`Task` dhe `Photo` janë konceptet e modulit C; `Photo` trashëgon nga `Document` i përbashkët dhe skedari ruhet përmes `FileStorage`. `overdue` nuk ruhet si gjendje: llogaritet nga `deadline` dhe `status` gjatë leximit. `markPhaseApproved` ruan projeksionin e ngjarjes në të dhënat e modulit `tasks`, që ndalimi i krijimit të detyrave të mbetet pas rinisjes së serverit.

#### DeSCRIPTR

| Pjesa | Përshkrimi i modulit C |
|---|---|
| **S – Gjendjet** | `Task.status` është `TODO`, `IN_PROGRESS` ose `DONE`; `Task.type` është `NORMAL` ose `CORRECTION`. Detyra `DONE` ka të paktën një fotografi dëshmuese. `overdue` është vlerë e llogaritur dhe nuk ndryshon statusin. Faza e aprovuar nuk pranon detyra të reja. |
| **C – Bashkëpunimet** | `TaskController` thërret `TasksFacade`, e cila delegon te `TaskService`. Shërbimi përdor `ProjectsFacade.assertProjectRole`, `FileStorage` dhe `EventBus`. `CorrectionRequestedHandler` kërkon krijimin e detyrës korrigjuese; `PhaseApprovedHandler` shënon fazën të mbyllur për krijime të reja. Moduli A merr `getPhaseTaskSummary`; njoftimet reagojnë ndaj `TaskAssigned` dhe `TaskCompleted`. |
| **R – Përgjegjësitë** | Krijon, cakton dhe përditëson detyrat; liston detyrat e punëtorit dhe të fazës; llogarit `overdue`; jep përmbledhjen për A; ruan lidhjet me fotografitë; krijon detyrë `CORRECTION` kur merr `CorrectionRequested`. |
| **I – Ndërfaqja** | `TasksFacade` ekspozon gjashtë operacionet e përcaktuara në SAD §4.5. Operacionet për `CorrectionRequested` dhe `PhaseApproved` janë trajtim i brendshëm i ngjarjeve, jo metoda të reja të fasadës. |
| **P – Vetitë** | Vetëm kompania mund të krijojë/caktojë detyra; vetëm punëtori i caktuar ose kompania mund ta ndryshojë statusin. `DONE` kërkon fotografi të ngarkuar. Leximi dhe ndryshimi i detyrës kufizohet te anëtarët e autorizuar të projektit. `overdue = deadline < now && status != DONE`. |
| **T – Kalimet** | `TODO → IN_PROGRESS` nga punëtori i caktuar; `IN_PROGRESS → DONE` kur ka së paku një foto; `DONE → IN_PROGRESS` nga kompania kur e rihap. `CorrectionRequested` krijon detyrë `CORRECTION/TODO`; `PhaseApproved` regjistrohet si mbyllje e fazës për krijime të reja. Kalimet e tjera të statusit refuzohen. |
| **R – Marrëdhëniet** | `Task` i përket një `Phase` dhe mund t’i caktohet një `User` me rol `WORKER`; `Photo` dëshmon punën e detyrës. C thërret D vetëm përmes `ProjectsFacade` dhe reagon ndaj ngjarjeve të A-së përmes `EventBus`; A thërret C vetëm përmes `TasksFacade`. Klasat ndjekin paketat `presentation/tasks`, `business/tasks` dhe `data/tasks`. |

**Pika për bashkërendim para kodimit:** `TasksFacade` merr `phaseId`, ndërsa `ProjectsFacade.assertProjectRole` kërkon `projectId`. Kontrata e miratuar nuk përcakton ende si e merr C `projectId` nga faza; Personat A dhe C duhet të dakordojnë zgjidhjen pa ndryshuar vetë kontratat e fasadave. Po ashtu, SAD/plan-i kërkon afat parazgjedhur për detyrën korrigjuese, por nuk cakton numër ditësh; vlera duhet dakorduar para implementimit.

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
| Krijo projekt | `createProject(name, address, municipality, plannedEndDate): Project` | `AuthService.getCurrentUserId()` kthen një përdorues të autentikuar | Krijohet projekti me `startDate` të ditës aktuale; krijuesi krijohet si `OWNER/ACTIVE`. |
| Fto anëtar | `inviteMember(projectId, email, role): Invitation` | Përdoruesi i kyçur është pronari aktiv i projektit; `email` i përket një përdoruesi ekzistues; `role` është `COMPANY`, `ARCHITECT` ose `WORKER` | Krijohet ftesa `INVITED`; publikohet `ProjectInvitationCreated(projectId, invitationId, inviteeId, role)`. |
| Prano ftesën | `acceptInvitation(invitationId): ProjectMember` | Përdoruesi i kyçur përputhet me të ftuarin; ftesa është `INVITED` | Ftesa shënohet e pranuar; krijohet anëtarësia `ACTIVE` me rolin e ftesës; publikohet `ProjectMemberAdded(projectId, ownerId, userId, role)`. |
| Tërhiq ftesën | `revokeInvitation(invitationId): void` | Përdoruesi i kyçur është pronari i projektit; ftesa është `INVITED` | Ftesa kalon në `REVOKED`; i ftuari nuk fiton qasje. |
| Largo anëtarin | `removeMember(projectId, memberId): void` | Përdoruesi i kyçur është pronari aktiv; anëtari i synuar është `ACTIVE` dhe nuk është pronari | Anëtarësia kalon në `REMOVED`; kontrolli i radhës përmes `assertProjectRole` refuzohet. |
| Listo projektet e mia | `listMyProjects(userId): Project[]` | Përdoruesi i kyçur përputhet me `userId` | Kthehen vetëm projektet me anëtarësi `ACTIVE` për atë përdorues; të dhënat nuk ndryshojnë. |
| Listo ftesat e mia | `listMyInvitations(userId): Invitation[]` | Përdoruesi i kyçur përputhet me `userId` | Kthehen vetëm ftesat `INVITED` për atë përdorues; të dhënat nuk ndryshojnë. |
| Listo anëtarët | `listProjectMembers(projectId): ProjectMember[]` | Përdoruesi i kyçur është anëtar aktiv i projektit | Kthehen vetëm anëtarësitë `ACTIVE` dhe rolet e tyre; të dhënat nuk ndryshojnë. |
| Kontrollo qasjen | `assertProjectRole(projectId, userId, roles): void` | Projekti ekziston; `roles` përmban të paktën një rol të vlefshëm | Përfundon vetëm nëse `userId` është anëtar `ACTIVE` me një nga rolet e kërkuara; përndryshe hidhet gabim autorizimi. |

#### BudgetService
<!-- Owner: B -->

| Operacioni | Sintaksa | Para-kusht | Pas-kusht |
|---|---|---|---|
| Cakto buxhetin e fazës | `setPhaseBudget(phaseId, amountCents): PhaseBudget` | Thirrësi është pronari i projektit; faza ekziston dhe nuk është aprovuar; `amountCents > 0`; buxheti ekzistues, nëse ka, është `OPEN` | Krijohet buxheti `OPEN` nëse mungon, përndryshe përditësohet `plannedAmountCents`; buxheti `CLOSED` nuk ndryshohet. |
| Regjistro shpenzim | `recordExpense(phaseId, amountCents, category, date, description, invoiceId?): Expense` | Thirrësi është kompania e projektit; faza ka buxhet `OPEN`; `amountCents > 0`; kategoria dhe përshkrimi nuk janë bosh; fatura, nëse jepet, është dokument i ngarkuar | Ruhet shpenzimi në `RECORDED`; publikohet `ExpenseRecorded`; publikohet `BudgetThresholdReached` për çdo prag të kaluar nga 80% ose 100%. |
| Konfirmo shpenzimin | `confirmExpense(expenseId): Expense` | Thirrësi është pronari; shpenzimi ekziston dhe është `RECORDED` | Ruhet statusi `CONFIRMED`; nuk ndryshojnë shuma dhe lidhja me fazën. |
| Kundërshto shpenzimin | `disputeExpense(expenseId, reason): Expense` | Thirrësi është pronari; shpenzimi ekziston dhe është `RECORDED`; `reason` nuk është bosh | Ruhet statusi `DISPUTED` dhe arsyeja; publikohet `ExpenseDisputed`. |
| Korrigjo shpenzimin | `correctExpense(expenseId, amountCents, category, date, description, invoiceId?): Expense` | Thirrësi është kompania; shpenzimi ekziston dhe është `DISPUTED`; buxheti i fazës është `OPEN`; shuma është pozitive; kategoria dhe përshkrimi nuk janë bosh; fatura, nëse jepet, është dokument i ngarkuar | Përditësohen të dhënat dhe statusi kthehet në `RECORDED`; publikohet `ExpenseRecorded`; llogaritet totali i ri dhe publikohen sinjalet e pragjeve që kalohen. |
| Listo shpenzimet | `listExpenses(projectId): Expense[]` | Thirrësi është pronari ose kompania e projektit | Kthehen shpenzimet e projektit pa ndryshuar të dhënat; punëtorëve u refuzohet qasja. |
| Merr përmbledhjen e kostos së fazës | `getPhaseCostSummary(phaseId): PhaseCostSummary` | Faza ekziston; thirrësi është pronari ose kompania e projektit | Kthehet `{ planned, spent, remaining, status }`, ku `spent` është shuma e `amountCents`, `remaining = planned - spent`, dhe `status` llogaritet nga raporti; të dhënat nuk ndryshojnë. |
| Merr përmbledhjen e buxhetit të projektit | `getProjectBudgetSummary(projectId): ProjectBudgetSummary` | Thirrësi është pronari ose kompania e projektit | Kthehen totalet sipas fazës dhe kategorisë; të dhënat nuk ndryshojnë dhe qasja e punëtorëve refuzohet. |
| Mbyll buxhetin e fazës | `closePhaseBudget(phaseId): void` *(e brendshme)* | Është marrë `PhaseApproved` me `phaseId` të vlefshëm | Buxheti ekzistues kalon në `CLOSED`; buxheti i mbyllur mbetet i mbyllur. Pas kësaj, regjistrimi dhe korrigjimi i shpenzimeve refuzohen. |

#### TaskService
<!-- Owner: C -->

| Operacioni | Sintaksa | Para-kusht | Pas-kusht |
|---|---|---|---|
| Krijo detyrë | `createTask(phaseId, title, description, deadline, assigneeId?): Task` | Thirrësi është `COMPANY`; faza nuk është e aprovuar/mbyllur; nëse caktohet punëtor, ai është anëtar aktiv me rolin `WORKER` | Ruhet detyra `NORMAL/TODO`; publikohet `TaskAssigned` nëse ka `assigneeId` |
| Cakto punëtor | `assignTask(taskId, workerId): void` | Detyra ekziston; thirrësi është `COMPANY`; punëtori është anëtar aktiv i projektit me rolin `WORKER` | Ruhet caktimi i punëtorit; publikohet `TaskAssigned(taskId, workerId)` |
| Ndrysho statusin | `updateStatus(taskId, status, photoIds?): void` | Detyra ekziston; thirrësi është punëtori i caktuar ose `COMPANY`; kalimi lejohet; për `DONE` ekziston së paku një foto e ngarkuar | Ruhet statusi dhe lidhja me fotot; për `DONE` publikohet `TaskCompleted(taskId, phaseId)` |
| Listo detyrat e mia | `getMyTasks(workerId): Task[]` | `workerId` i përket përdoruesit të kyçur | Kthehen vetëm detyrat e caktuara atij punëtori, sipas afatit në rritje; `overdue` llogaritet gjatë leximit |
| Përmbledh detyrat e fazës | `getPhaseTaskSummary(phaseId): { total, done, open, overdue }` | Faza ekziston | Kthehen numri total, të përfunduara, të hapura dhe të vonuara; përdoret nga A për dorëzimin dhe pamjen e fazës |
| Listo detyrat e fazës | `getPhaseTasks(phaseId): Array<Task & { overdue: boolean }>` | Faza ekziston; thirrësi është anëtar aktiv i projektit | Kthehen detyrat e fazës me `overdue` të llogaritur nga afati dhe statusi |

## 3. Hartimi ndërmjet modeleve
<!-- Owner: B -->

### 3.1 Nga modeli konceptual te klasat

| Koncepti | Përfaqësimi në DDD |
|---|---|
| `Expense` | Entiteti `business/budget/Expense`; ruhet nga `ExpenseRepository` dhe lidhet me fazën përmes `phaseId`. Gjendja dhe `amountCents` mbahen në këtë entitet. |
| `Invoice` | Dokumenti i faturës që lidhet me `Expense` përmes `invoiceId`. Skedari dhe metadata e dokumentit menaxhohen në pjesën e përbashkët `Document`/`FileStorage`; B përdor identifikuesin dhe nuk ruan skedarin në `ExpenseRepository`. |
| `Document` | Koncept i përbashkët, i përfaqësuar nga shërbimi i përbashkët `FileStorage` dhe rreshti i dokumentit. Fatura është opsionale për një shpenzim. |
| `Phase.plannedBudget` | Përgjegjësia e buxhetit modelohet si `PhaseBudget` në `business/budget`, me `phaseId`, `plannedAmountCents` dhe `status`; ruhet nga `BudgetRepository`. B nuk ndryshon klasën ose tabelën e fazave të A-së. |
| Marrëdhënia `Phase`–`Expense` | `phaseId` në `PhaseBudget` dhe `Expense` e lidh secilin rekord me fazën; detajet e fazës merren përmes identifikuesit, jo përmes një importi të klasës së A-së. |

`Invoice` është specializim konceptual i `Document`; detajet fizike të faturës varen nga skema e
përbashkët e dokumenteve. Kontrata e këtij moduli ruan vetëm `invoiceId` te shpenzimi dhe e kalon
ngarkimin te `FileStorage`.

### 3.2 Nga modulet e SAD te paketat

| Pjesa e SAD | Paketa / klasat në DDD | Përgjegjësia |
|---|---|---|
| API dhe paraqitja e modulit B | `presentation/budget`: `BudgetController`, `ExpenseController` | Merr kërkesat, nxjerr të dhënat e kërkesës dhe thërret vetëm `IBudgetFacade`. |
| Rregullat dhe kontrata e modulit B | `business/budget`: `IBudgetFacade`, `BudgetFacade`, `BudgetService`, `PhaseBudget`, `Expense`, `BudgetAlertStrategy`, `PercentageAlertStrategy`, `PhaseApprovedHandler` | Zbaton operacionet e SAD §4.4, validon rolet e gjendjet, llogarit përmbledhjet dhe pragjet, si dhe reagon ndaj `PhaseApproved`. |
| Ruajtja e të dhënave të modulit B | `data/budget`: `BudgetRepository`, `ExpenseRepository` dhe tipet `*Record` | Lexon dhe ruan buxhetet e fazave dhe shpenzimet; përdor shtresën e përbashkët të databazës. |
| Bashkëpunimet ndërmjet moduleve | `IProjectsFacade`, `EventBus`, `FileStorage` (të përbashkëta / fasada) | B kontrollon rolet përmes fasadës së D-së, shkëmben ngjarje përmes `EventBus` dhe ruan faturat përmes shërbimit të skedarëve. |

Varësitë ndjekin drejtimin `presentation → business → data`. Modulet e tjera nuk importojnë
`BudgetService` ose repozitorët; A merr përmbledhjen e fazës përmes `IBudgetFacade`, ndërsa
`PhaseApproved` arrin te B përmes `EventBus`.

## 4. Modelet e projektimit (design patterns)
<!-- Where each pattern appears in the design and in the code. -->

### 4.1 Facade: ProjectsFacade
<!-- Owner: D -->

`ProjectsFacade` është hyrja e vetme publike e modulit `projects` dhe zbaton `IProjectsFacade`.
Ajo delegon nëntë operacionet e SAD §4.2 te `ProjectService`, pa mbajtur rregulla biznesi ose qasje
drejtpërdrejt në databazë. `ProjectController` e përdor për rrugët e projektit dhe të anëtarësisë;
modulet A, B dhe C e përdorin vetëm për `assertProjectRole(projectId, userId, roles)`.

Sintaksa e fasadës mbetet saktësisht ajo e SAD-it: nuk shtohet `actorId` në ndërfaqe. Për
veprimet që kanë nevojë për përdoruesin e kyçur, `ProjectService` e merr atë nga `AuthService`;
`ProjectController` nuk kalon identitetin si parametër të ri. Klasat `ProjectService`,
repozitoret dhe llogjika e gjendjeve mbeten të fshehura nga modulet e jashtme.

### 4.2 Facade: PhasesFacade
<!-- Owner: A -->

### 4.3 Facade: BudgetFacade
<!-- Owner: B -->

`BudgetFacade` është hyrja e vetme publike e modulit `budget` dhe zbaton `IBudgetFacade`. Ajo
delegon tetë operacionet e SAD §4.4 te `BudgetService`, pa mbajtur rregulla biznesi ose qasje direkte
në databazë. `BudgetController` dhe `ExpenseController` e përdorin për API-në e modulit; moduli A
thërret vetëm `getPhaseCostSummary(phaseId)`. Klasat e tjera dhe repozitorët mbeten të fshehur nga
modulet e jashtme.

### 4.4 Facade: TasksFacade
<!-- Owner: C -->

`TasksFacade` është pika e vetme publike e modulit `tasks`. Ajo ofron gjashtë operacionet e SAD §4.5 dhe delegon te `TaskService`; nuk përmban rregulla të statusit, qasje direkte në databazë ose logjikë të ngjarjeve. `TaskController` e përdor fasadën për rrugët `/api/tasks/...`, ndërsa A e përdor drejtpërdrejt për `getPhaseTaskSummary(phaseId)`. Modulet e tjera nuk importojnë `TaskService`, `TaskFactory`, handler-at ose `TaskRepository`.

### 4.5 Observer dhe Singleton (EventBus)
<!-- Owner: A -->

### 4.6 State: cikli i jetës së fazës
<!-- Owner: A -->

### 4.7 Strategy: paralajmërimet e buxhetit
<!-- Owner: B -->

`BudgetService` përdor ndërfaqen `BudgetAlertStrategy` për të përcaktuar nëse totali i shpenzimeve
ka kaluar pragun 80% ose 100% të buxhetit të planifikuar. `PercentageAlertStrategy` është zbatimi
fillestar: merr totalin para dhe pas regjistrimit ose korrigjimit dhe kthen pragjet e sapokaluara;
shërbimi publikon `BudgetThresholdReached` për secilin prag përmes `EventBus`. Kështu rregullat e
pragut ndahen nga ruajtja, validimi dhe përditësimi i shpenzimit. Nëse pragu ndryshon, mund të
shtohet ose zëvendësohet një strategji pa ndryshuar `ExpenseRepository` ose rregullat e tjera të
`BudgetService`.

### 4.8 Factory: detyrat
<!-- Owner: C -->

`TaskFactory` centralizon krijimin e dy llojeve të detyrave. `createNormalTask(...)` krijon objekt me `type = NORMAL` dhe `status = TODO`; `createCorrectionTask(event)` krijon `CORRECTION/TODO`, kopjon `phaseId` dhe komentin e pronarit nga `CorrectionRequested`, dhe përdor afatin e parazgjedhur të dakorduar nga ekipi. Fabrika vetëm ndërton objektin: `TaskService` verifikon rregullat, e ruan përmes `TaskRepository` dhe publikon eventet përkatëse. Kështu logjika e krijimit nuk përsëritet në endpoint dhe handler.

## 5. Arsyetimi i dizajnit të detajuar
<!-- Owner: C -->

Problemi kryesor i modulit C është ndjekja e punës konkrete në secilën fazë: kompania e ndan punën në detyra, cakton punëtorë dhe afate, ndërsa punëtori raporton përfundimin me fotografi. Kufizimet janë ndarja në module, kontrolli i roleve përmes `ProjectsFacade`, ruajtja e fotove përmes shërbimit të përbashkët dhe përdorimi i ngjarjeve të miratuara.

U shqyrtua ruajtja e `overdue` si status, një proces periodik që e ndryshon statusin, ose llogaritja gjatë leximit. Zgjidhet llogaritja nga afati dhe statusi në çdo lexim: shmanget statusi i dyfishtë dhe nuk ka vonesë të procesit periodik. Për detyrat korrigjuese u shqyrtua thirrja e drejtpërdrejtë e modulit C nga A; zgjidhet `CorrectionRequested` në `EventBus`, që A të mos varet nga `TaskService`. `TaskFactory` ndan krijimin e detyrës normale nga ajo korrigjuese, ndërsa `TaskService` mbetet përgjegjëse për validimin dhe ruajtjen.

Fotot nuk ruhen si skedarë brenda modulit `tasks`; ato ngarkohen nga shërbimi i përbashkët dhe `Task` ruan vetëm identifikuesit e provave. Ngjarja `PhaseApproved` duhet të ruhet si projeksion i fazës së mbyllur në të dhënat e C-së, që rregulli të mbijetojë rinisjen e serverit. Para kodimit, A dhe C duhet të dakordojnë mënyrën si C merr `projectId` për kontrollin e rolit; ekipi duhet gjithashtu të caktojë afatin numerik të parazgjedhur të detyrës korrigjuese.

## 6. Fjalori
<!-- Owner: A. Albanian term · English term · meaning. -->
