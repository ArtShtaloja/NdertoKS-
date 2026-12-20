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

#### Diagram klasash dhe tipesh

**Figura 1.1-a: Klasat, ndërfaqet dhe tipet e modulit D nëpër shtresa dhe varësitë e tyre**

```mermaid
classDiagram
    direction TB

    namespace presentation_projects {
        class ProjectController {
            -facade: IProjectsFacade
            -auth: AuthService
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
            +canCreateProject(userId) Promise~boolean~
            +createProject(actorId, name, address, municipality, plannedEndDate) Promise~Project~
            +inviteMember(actorId, projectId, email, role, companyMemberId?) Promise~Invitation~
            +assignWorkerToCompany(actorId, projectId, workerMemberId, companyMemberId) Promise~void~
            +acceptInvitation(actorId, invitationId) Promise~ProjectMember~
            +revokeInvitation(actorId, invitationId) Promise~void~
            +removeMember(actorId, projectId, memberId) Promise~void~
            +listMyProjects(userId) Promise~Project[]~
            +listMyInvitations(userId) Promise~Invitation[]~
            +listProjectMembers(actorId, projectId) Promise~ProjectMember[]~
            +assertProjectRole(projectId, userId, roles) Promise~void~
        }
        class ProjectsFacade {
            -service: ProjectService
        }
        class ProjectService {
            -projects: ProjectRepository
            -members: ProjectMemberRepository
            -invitations: InvitationRepository
            -bus: EventBus
            +createProject(actorId, ...)
            +inviteMember(actorId, ...)
            +acceptInvitation(actorId, ...)
            +revokeInvitation(actorId, ...)
            +removeMember(actorId, ...)
            +listMyProjects(...)
            +listMyInvitations(...)
            +listProjectMembers(actorId, ...)
            +assertProjectRole(...)
            -assertOwner(projectId, userId) void
        }
        class Project {
            <<interface>>
            +id: number
            +name: string
            +address: string
            +municipality: string
            +startDate: string
            +plannedEndDate: string
        }
        class ProjectMember {
            <<interface>>
            +id: number
            +projectId: number
            +userId: number
            +name: string
            +role: ProjectRole
            +status: MembershipStatus
            +joinedAt: string
            +companyMemberId: number?
        }
        class Invitation {
            <<interface>>
            +id: number
            +projectId: number
            +inviteeId: number
            +role: ProjectRole
            +companyMemberId: number?
            +status: InvitationStatus
            +createdAt: string
            +acceptedAt: string?
        }
        class ProjectRole {
            <<type>>
            OWNER
            COMPANY
            ARCHITECT
            WORKER
        }
        class MembershipStatus {
            <<type>>
            ACTIVE
            REMOVED
        }
        class InvitationStatus {
            <<type>>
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
            +findByIdAndProject(memberId, projectId) ProjectMemberRecord
            +updateStatus(memberId, from, to) boolean
        }
        class InvitationRepository {
            +insert(invitation) InvitationRecord
            +findById(invitationId) InvitationRecord
            +findByInvitee(userId) InvitationRecord[]
            +findInviteeIdByEmail(email) number
            +updateStatus(invitationId, from, to) boolean
            +acceptWithMember(invitationId, member) ProjectMemberRecord
        }
        class ProjectRecord {
            <<interface>>
        }
        class ProjectMemberRecord {
            <<interface>>
            +userName: string
        }
        class InvitationRecord {
            <<interface>>
        }
    }

    namespace business_shared {
        class AuthService {
            <<shared>>
            +getCurrentUserId(token) number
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
    ProjectController ..> AuthService : nxjerr actorId nga JWT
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

`Project`, `ProjectMember` dhe `Invitation` janë `interface` TypeScript që përcaktojnë format e objekteve të domenit të kthyera nga `IProjectsFacade`; zbatimi nuk ka klasa të veçanta domeni me sjellje. `ProjectRole`, `MembershipStatus` dhe `InvitationStatus` janë tipe union me vlerat e treguara në diagram. `ProjectService` zbaton rregullat dhe harton rekordet e shtresës së të dhënave në këto forma të tipizuara.

`ProjectMember` përfshin emrin e llogarisë së përdoruesit. `ProjectMemberRepository` dhe `InvitationRepository` e marrin atë me lidhjen `project_members.user_id = users.id`; emri nuk ruhet kopje në tabelën e anëtarësisë. `companyMemberId` lidh një anëtar `WORKER` me anëtarësinë aktive `COMPANY` në të njëjtin projekt; `Invitation.companyMemberId` ruan të njëjtën kompani sponsorizuese derisa ftesa të pranohet.

**Politika e zbatimit për krijimin dhe firmat.** Llogaria pa anëtarësi aktive dhe pa ftesa të hapura mund të krijojë projektin e parë. Pronari aktiv mund të krijojë projekte të tjera. Një anëtar jo-pronar ose përdorues me ftesë të hapur nuk mund të krijojë projekt; pranimi i ftesës nuk ndryshon këtë të drejtë. Pronari fton kompani dhe arkitektë, ose fton punëtor në emër të një kompanie aktive. Kompania fton vetëm punëtorë dhe këta lidhen me anëtarësinë e kompanisë ftuese. Punëtori bëhet anëtar vetëm pasi pranon ftesën. Kompania sheh punëtorët e vet; A/B/C marrin anëtarësitë përmes `IProjectsFacade`, ndërsa C verifikon të njëjtën lidhje para caktimit të detyrës.

`ProjectController` nxjerr `actorId` nga header-i `Authorization: Bearer <token>` me
`AuthService.getCurrentUserId(token)` dhe ia kalon operacioneve të fasadës që veprojnë në emër të
përdoruesit. `ProjectService` nuk lexon token ose kontekst të fshehur. `assertProjectRole` është
asinkron, sepse kontrollon anëtarësinë në databazë; projekti i munguar jep `NotFoundError`, ndërsa
anëtarësia joaktive ose roli i palejuar jep `ForbiddenError`. `ProjectMemberRepository` ruan gjendjen
`ACTIVE` ose `REMOVED`; `InvitationRepository` ruan ftesën `INVITED` ose `REVOKED`, me `acceptedAt`
për pranimin. `acceptWithMember` e shënon ftesën si të pranuar dhe krijon anëtarësinë `ACTIVE`
në një transaksion.

#### DeSCRIPTR

| Pjesa | Përshkrimi i modulit D |
|---|---|
| **S – Gjendjet** | `ProjectMember.status` është `ACTIVE` ose `REMOVED`; `Invitation.status` është `INVITED` ose `REVOKED`. Krijimi i projektit bën krijuesin `OWNER/ACTIVE`; pranimi i ftesës krijon anëtarësinë `ACTIVE`, ndërsa largimi e kalon në `REMOVED`. |
| **C – Bashkëpunimet** | `ProjectController` merr `actorId` nga JWT përmes `AuthService` dhe thërret vetëm `IProjectsFacade`; `ProjectsFacade` delegon te `ProjectService`. Shërbimi përdor tre repozitorët dhe publikon ngjarje përmes `EventBus`; njoftimet i trajton dëgjuesi i përbashkët. |
| **R – Përgjegjësitë** | Krijon projektin; fton përdorues ekzistues; pranon ose tërheq ftesa; largon anëtarë; liston projektet, ftesat dhe anëtarët; kontrollon rolet për A, B dhe C. |
| **I – Ndërfaqja** | `IProjectsFacade` ekspozon njëmbëdhjetë operacionet e SAD §4.2 dhe shtesat e politikës së projektit. Operacionet që kryhen në emër të përdoruesit marrin `actorId` si parametrin e parë; `assertProjectRole(projectId, userId, roles): Promise<void>` është asinkron dhe përdoret nga modulet e tjera. Projekti që mungon jep `NotFoundError`; anëtarësia joaktive ose roli i palejuar jep `ForbiddenError`. |
| **P – Vetitë** | Pronari aktiv fton COMPANY/ARCHITECT dhe mund të ftojë WORKER për një kompani aktive; kompania fton vetëm WORKER për vete dhe mund të tërheqë vetëm ftesat e veta të punëtorëve. Vetëm pronari cakton firmën e një punëtori dhe largon anëtarë; kompania nuk largohet derisa punëtorët e saj aktivë të ricaktohen ose largohen. Roli `OWNER` nuk jepet përmes ftesës dhe pronari nuk mund të largohet. Qasje jep vetëm anëtarësia `ACTIVE` me rolin e kërkuar; roli është i kufizuar në projektin përkatës. |
| **T – Kalimet** | `createProject` krijon `OWNER/ACTIVE`; `inviteMember` krijon ftesë `INVITED`; `acceptInvitation` vendos `acceptedAt` dhe krijon anëtarësinë `ACTIVE`; `revokeInvitation` kalon `INVITED → REVOKED`; `removeMember` kalon `ACTIVE → REMOVED`. Kalimet që nuk janë në tabelë refuzohen. |
| **R – Marrëdhëniet** | `Project` ka anëtarësitë dhe ftesat e veta. `ProjectMember` ruan `userId`, `name`, `projectId`, rolin, gjendjen dhe `companyMemberId` për punëtorin; `Invitation` ruan `inviteeId`, `projectId`, rolin dhe kompaninë sponsorizuese; `User` është koncept i përbashkët dhe D nuk menaxhon autentifikimin. Modulet A, B dhe C thërrasin vetëm `IProjectsFacade`; D nuk thërret modulet e tyre. |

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
të `PhaseService`. `PhaseController` e merr nga tokeni JWT i kërkesës me
`AuthService.getCurrentUserId(token)` (pjesa e përbashkët e autentifikimit), dhe ia jep fasadës. Emrat e metodave, parametrat e tjerë dhe tipet e kthimit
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
            -auth: AuthService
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
            -files: FileStorage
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
            -assertProjectPhoto(photoId, projectId) void
            -saveStatus(phase, from) void
            -saveDecision(phase, from, decision, comment, actorId) PhaseReview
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
        class AuthService {
            +getCurrentUserId(token) number
        }
        class FileStorage {
            <<interface>>
            +assertBelongsToProject(documentId, projectId, category) void
        }
    }

    PhaseController ..> IPhasesFacade : thërret
    PhaseController ..> AuthService : actorId
    IPhasesFacade <|.. PhasesFacade
    PhasesFacade --> PhaseService
    PhaseService --> PhaseRepository
    PhaseService --> ProgressReportRepository
    PhaseService --> PhaseReviewRepository
    PhaseService ..> IProjectsFacade : rolet
    PhaseService ..> ITasksFacade : detyrat
    PhaseService ..> IBudgetFacade : kostot
    PhaseService ..> FileStorage : fotot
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
Fotot e raportit ngarkohen me rrugën e përbashkët të dokumenteve të B-së, `POST /api/budget/documents`
(`category = PHOTO`), që kthen `id`-në e dokumentit; formulari pastaj ia dërgon serverit vetëm
`photoIds`. Komponenti `ReportPhotos` i shfaq fotot me `GET /api/budget/documents/:id/content`.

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
| `addProgressReport` | `loadPhase` → roli `COMPANY` → `phase.canAddReport()`, përndryshe `InvalidTransitionError` → përshkrimi nuk është bosh → `assertProjectPhoto` për çdo foto (shih **I**) → `ProgressReportRepository.insert` |
| `submitForApproval` | Figura 1.2-c |
| `approvePhase` | `loadPhase` → roli `OWNER` → `phase.approve()` → `PhaseRepository.saveDecision(phaseId, AWAITING_APPROVAL, APPROVED, vendimi)` → `publish(PhaseApproved {phaseId, projectId, ownerId})`, ku `ownerId` = `actorId` |
| `requestCorrection` | `loadPhase` → roli `OWNER` → komenti nuk është bosh → `phase.requestCorrection()` → `PhaseRepository.saveDecision(phaseId, AWAITING_APPROVAL, CORRECTION_REQUESTED, vendimi)` → `publish(CorrectionRequested {phaseId, projectId, comment})` |
| `getPhaseDetail` | `loadPhase` → çdo rol → raportet, vendimet dhe `ITasksFacade.getPhaseTaskSummary` → `IBudgetFacade.getPhaseCostSummary` vetëm nëse `canSeeCosts` kthen `true` |
| `getProjectOverview` | çdo rol në `projectId` → `PhaseRepository.findByProject` → për çdo fazë `getPhaseTaskSummary`, dhe `getPhaseCostSummary` vetëm nëse `canSeeCosts` kthen `true` |

##### R – Përgjegjësitë

| Klasa | Çka di | Çka bën |
|---|---|---|
| `PhaseController` | fasadën `IPhasesFacade` dhe `AuthService` | Merr kërkesën HTTP, e kontrollon formën e të dhënave me `zod`, merr `actorId` nga tokeni me `AuthService` (ose kthen 401), thërret fasadën dhe kthen JSON me kodin HTTP përkatës. Nuk ka rregulla biznesi. |
| `PhasesFacade` | `PhaseService` | Dera e vetme e modulit: zbaton `IPhasesFacade` dhe çdo thirrje ia jep `PhaseService`. Kush e përdor modulin njeh vetëm ndërfaqen. |
| `PhaseService` | 3 repozitorët, fasadat e B, C dhe D, `FileStorage`, `EventBus` | Zbaton rregullat e SAD §4.3: kontrollon rolin, i kërkon fazës kalimin, kontrollon 0 detyra të hapura, ruan përmes repozitorëve, publikon ngjarjet dhe mbledh detajet nga B dhe C. I kthen rreshtat (`*Record`) në objekte domeni dhe hedh `ConflictError` kur repozitori tregon se gjendja ndryshoi ndërkohë. Me `canSeeCosts` vendos kush i sheh kostot, dhe me `assertProjectPhoto` kontrollon fotot e raportit. |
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

**Rrugët HTTP të `PhaseController`.** Të gjitha kërkojnë kreun `Authorization: Bearer <token>`.
Kontrolluesi ia jep tokenin `AuthService.getCurrentUserId(token)`. Kur kreu mungon, ose kur
`getCurrentUserId` dështon me çfarëdo gabimi (token i pavlefshëm, i falsifikuar ose i skaduar),
vetë `PhaseController` kthen 401 dhe nuk e thërret fasadën.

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

Në JSON, `Phase` kthehet me fushën `status` (vlerë e `PhaseStatus`), jo me objektin e gjendjes. Këtë e
bën metoda `Phase.toJSON()`, që `res.json()` e thërret vetë.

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

**Gabimet.** Klasat e gabimeve janë në `business/shared`, pjesë e skeletit të `backend/` (A). Të
gjitha zgjerojnë `AppError`, që mban kodin HTTP (`statusCode`). Trajtuesi i përbashkët i gabimeve
(`errorHandler.ts`) e kthen çdo `AppError` në kodin e vet dhe çdo gabim tjetër në 500.

| Gabimi | Kur | HTTP |
|---|---|---|
| `ValidationError` | të dhënat nuk vlejnë: emër bosh, `plannedStart` pas `plannedEnd`, përshkrim bosh i raportit, foto që nuk është ngarkuar në këtë projekt, koment bosh te korrigjimi | 400 |
| — (e kthen vetë `PhaseController`) | kreu `Authorization` mungon, ose `AuthService.getCurrentUserId` dështon | 401 |
| `ForbiddenError` | `assertProjectRole` e refuzon thirrësin | 403 |
| `NotFoundError` | faza nuk ekziston, ose projekti nuk ekziston (e hedh `assertProjectRole` i D-së) | 404 |
| `ConflictError` | faza ka detyra të hapura, ose gjendja u ndryshua nga një kërkesë tjetër ndërkohë | 409 |
| `InvalidTransitionError` (zgjeron `ConflictError`) | veprimi nuk lejohet në gjendjen aktuale të fazës | 409 |

**Ndërfaqet e kërkuara:**

| Ndërfaqja | Metoda | Nga | Ku e përdor `PhaseService` |
|---|---|---|---|
| `IProjectsFacade` | `assertProjectRole(projectId, userId, roles): void` | D | Para çdo operacioni, dhe te `canSeeCosts` |
| `ITasksFacade` | `getPhaseTaskSummary(phaseId): { total, done, open, overdue }` | C | Te `submitForApproval` (kërkon `open = 0`), te detajet dhe te pamja e projektit |
| `IBudgetFacade` | `getPhaseCostSummary(phaseId): PhaseCostSummary` | B | Te detajet dhe te pamja e projektit, vetëm kur `canSeeCosts` kthen `true` |
| `EventBus` | `getInstance()`, `publish(event)` | e përbashkët (A, §4.5) | Publikon `PhaseSubmitted`, `PhaseApproved` dhe `CorrectionRequested` |
| `FileStorage` | `assertBelongsToProject(documentId, projectId, "PHOTO"): void` | e përbashkët (B) | Te `addProgressReport`, një herë për çdo `photoId` të ndryshëm (`assertProjectPhoto`). Nëse dokumenti nuk është foto e këtij projekti, `FileStorage` hedh `NotFoundError` dhe `PhaseService` e kthen në `ValidationError` (400), si në op-spec-in e §2.2. |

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
| **Varësi vetëm nga ndërfaqet** | `PhaseService` i merr repozitorët, `IProjectsFacade`, `ITasksFacade`, `IBudgetFacade`, `FileStorage` dhe `EventBus` në konstruktor. Në kod `index.ts` jep fasadat e vërteta dhe `LocalFileStorage` (§4.2); në testet me Vitest, objekte të rreme. |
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
  - `PhaseController` → `IPhasesFacade` dhe `AuthService` (`business/shared`);
  - `PhasesFacade` → `PhaseService`;
  - `PhaseService` → 3 repozitorët dhe tipet `*Record`, `IProjectsFacade`, `ITasksFacade`,
    `IBudgetFacade`, `FileStorage` dhe `EventBus`;
  - repozitorët → tipet `*Record` dhe `Database` (`data/shared`, B).
- **Rregulli i shtresave:** asnjë varësi nuk shkon lart dhe asnjë nuk e kapërcen një shtresë.
  `data/phases` importon vetëm nga `data/shared`. Klasat e `business/phases` nuk importojnë asgjë
  nga `data/shared`, prandaj transaksioni ndodh brenda `data/phases`. Përjashtim i vetëm është skedari
  lidhës `index.ts`: ai krijon `LocalFileStorage` nga `data/shared` dhe ia jep `PhaseService` si
  ndërfaqen `FileStorage` të `business/shared`, njësoj si `index.ts` i B-së dhe i C-së.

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
            +setPhaseBudget(actorId, phaseId, amountCents) PhaseBudget
            +recordExpense(actorId, phaseId, amountCents, category, date, description, invoiceId?) Expense
            +confirmExpense(actorId, expenseId) Expense
            +disputeExpense(actorId, expenseId, reason) Expense
            +correctExpense(actorId, expenseId, amountCents, category, date, description, invoiceId?) Expense
            +listExpenses(actorId, projectId) Expense[]
            +getPhaseCostSummary(phaseId) PhaseCostSummary
            +getPhaseCostSummaryForUser(actorId, phaseId) PhaseCostSummary
            +getProjectBudgetSummary(actorId, projectId) ProjectBudgetSummary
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
            -files: FileStorage
            +setPhaseBudget(...)
            +recordExpense(...)
            +confirmExpense(...)
            +disputeExpense(...)
            +correctExpense(...)
            +listExpenses(...)
            +getPhaseCostSummary(...)
            +getPhaseCostSummaryForUser(actorId, phaseId)
            +getProjectBudgetSummary(...)
            +closePhaseBudget(phaseId)
            -publishThresholds(phaseId, before, after, planned)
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
        class ProjectBudgetSummary {
            +projectId: number
            +planned: number
            +spent: number
            +remaining: number
            +phases: ProjectPhaseCostSummary[]
            +categories: CategoryTotal[]
        }
        class ProjectPhaseCostSummary {
            +phaseId: number
            +phaseName: string
            +planned: number
            +spent: number
            +remaining: number
            +status: BudgetIndicator
        }
        class CategoryTotal {
            +category: string
            +amountCents: number
        }
    }

    namespace data_budget {
        class BudgetRepository {
            +insert(phaseId, amountCents) PhaseBudgetRecord
            +findByPhase(phaseId) PhaseBudgetRecord
            +findByProject(projectId) ProjectPhaseBudgetRow[]
            +findPhaseContext(phaseId) PhaseContext?
            +updateAmount(phaseId, amountCents) PhaseBudgetRecord?
            +close(phaseId) boolean
        }
        class ExpenseRepository {
            +insert(expense) ExpenseRecord
            +findById(expenseId) ExpenseRecord
            +findByProject(projectId) ExpenseRecord[]
            +findByPhase(phaseId) ExpenseRecord[]
            +update(expense, expectedStatus) boolean
            +sumByPhase(phaseId) number
            +sumByCategory(projectId) CategoryTotal[]
        }
        class PhaseBudgetRecord {
            <<interface>>
            +id: number
            +phaseId: number
            +plannedAmountCents: number
            +status: BudgetStatus
        }
        class ProjectPhaseBudgetRow {
            <<interface>>
            +phaseId: number
            +phaseName: string
            +plannedAmountCents: number
            +status: BudgetStatus?
        }
        class PhaseContext {
            +projectId: number
            +status: string
            +name: string
        }
        class ExpenseRecord {
            <<interface>>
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
            +store(projectId, uploadedBy, category, file) StoredDocument
            +findById(documentId) StoredDocument?
            +assertBelongsToProject(documentId, projectId, category?) void
            +getAbsolutePath(document) string
        }
        class StoredDocument {
            <<interface>>
            +id: number
            +projectId: number
            +uploadedBy: number
            +originalName: string
            +storedName: string
            +mimeType: string
            +category: DocumentCategory
            +sizeBytes: number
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
    BudgetService ..> FileStorage : verifikon faturat
    FileStorage ..> StoredDocument : kthen metadata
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
| **S – Gjendjet** | `Expense.status` është `RECORDED`, `CONFIRMED` ose `DISPUTED`. `PhaseBudget.status` është `OPEN` ose `CLOSED`. Treguesi `WITHIN_BUDGET`, `NEAR_LIMIT` ose `OVER_BUDGET` llogaritet nga shpenzimi kundrejt planit; për plan zero rezulton `WITHIN_BUDGET`. Treguesi nuk është gjendje e ruajtur. |
| **C – Bashkëpunimet** | `BudgetController` dhe `ExpenseController` thërrasin `IBudgetFacade`; `BudgetFacade` delegon te `BudgetService`. Shërbimi përdor dy repozitorët, `IProjectsFacade` për rolet, `BudgetAlertStrategy` për pragjet dhe `EventBus` për ngjarjet. `PhaseApprovedHandler` reagon ndaj `PhaseApproved` dhe mbyll buxhetin. Faturat lidhen përmes `FileStorage`. |
| **R – Përgjegjësitë** | Cakton buxhetin e fazës; regjistron, liston, konfirmon, kundërshton dhe korrigjon shpenzimet; llogarit përmbledhjet e kostos dhe të projektit; publikon `ExpenseRecorded`, `ExpenseDisputed` dhe `BudgetThresholdReached`; mbyll buxhetin kur aprovohet faza. |
| **I – Ndërfaqja** | `IBudgetFacade` ekspozon operacionet e SAD §4.4 me `actorId` për kontrollin e roleve. `getPhaseCostSummary(phaseId)` është hyrja e brendshme e përdorur nga A pasi ka kontrolluar rolin; `getPhaseCostSummaryForUser(actorId, phaseId)` shërben endpoint-in e B. `PhaseApprovedHandler.handle(event)` është trajtim i brendshëm i ngjarjes, jo metodë e fasadës. |
| **P – Vetitë** | Pronari cakton planin dhe shqyrton shpenzimet; kompania regjistron dhe korrigjon shpenzime. Veprimet e përdoruesit kontrollojnë rolin përmes `IProjectsFacade`; thirrja e brendshme e A-së për përmbledhjen e fazës mbështetet në kontrollin paraprak të A-së, ndërsa mbyllja vjen nga `PhaseApproved`. Regjistrimi dhe korrigjimi kërkojnë buxhet `OPEN`; konfirmimi dhe kundërshtimi kërkojnë vetëm `RECORDED` dhe mund të kryhen edhe pas mbylljes së buxhetit. Shumat janë cent euro; `spent` është shuma e shpenzimeve dhe `remaining = planned - spent`. Shpenzimet kërkojnë shumë pozitive deri në kufirin e kolonës `INT`, datë kalendarike të vlefshme, kategori jo bosh deri në 120 karaktere dhe përshkrim jo bosh. Fatura opsionale duhet të jetë dokument i tipit `INVOICE` në të njëjtin projekt. Kostot nuk u shfaqen punëtorëve. |
| **T – Kalimet** | `recordExpense` krijon `RECORDED`; `confirmExpense` kalon `RECORDED → CONFIRMED`; `disputeExpense` kalon `RECORDED → DISPUTED`; `correctExpense` kalon `DISPUTED → RECORDED` dhe e përditëson shpenzimin. Buxheti kalon `OPEN → CLOSED` pas `PhaseApproved`. Kalimet e tjera refuzohen; `CLOSED` nuk rihapet në këtë version. |
| **R – Marrëdhëniet** | `Expense` lidhet me një `PhaseBudget` përmes `phaseId`; `invoiceId` referon një `Document` të menaxhuar nga shërbimi i përbashkët. B thërret D vetëm përmes `ProjectsFacade`, merr ngjarjen e A-së përmes `EventBus` dhe i ofron A-së `getPhaseCostSummary()` përmes `IBudgetFacade`. Klasat ndjekin paketat `presentation/budget`, `business/budget` dhe `data/budget`. |

`PhaseApproved` përmban `phaseId` që `PhaseApprovedHandler` të mbyllë buxhetin përkatës. Fushat e
ngjarjes përputhen me katalogun në SAD dhe kontratën e përbashkët të `EventBus`. Operacionet që
kontrollojnë rolin marrin `actorId`; përmbledhja e brendshme që A thërret nuk e merr, sepse A e
kontrollon rolin përpara thirrjes. Endpoint-i i B përdor metodën e autorizuar
`getPhaseCostSummaryForUser`.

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
        +createNormalTask(phaseId, title, description, deadline, assigneeId, companyMemberId)
        +createCorrectionTask(event, deadline)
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
        +photoIds: number[]
        +isOverdue(now)
    }
    class TaskRecord {
        +companyMemberId: number?
        +photoIds: number[]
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
    class ProjectMemberRemovedHandler {
        +handle(event)
    }
    class ProjectWorkerCompanyChangedHandler {
        +handle(event)
    }
    class TaskFilePhotoVerifier {
        +assertBelongsToProject(photoIds, projectId)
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
    TaskService --> TaskFilePhotoVerifier : validates evidence
    TaskFilePhotoVerifier ..> FileStorage : verifies project ownership
    TaskService ..> EventBus : publishes task events
    EventBus ..> CorrectionRequestedHandler : dispatches
    EventBus ..> PhaseApprovedHandler : dispatches
    EventBus ..> ProjectMemberRemovedHandler : dispatches
    EventBus ..> ProjectWorkerCompanyChangedHandler : dispatches
    CorrectionRequestedHandler --> TaskService : requests correction task
    ProjectMemberRemovedHandler --> TaskService : releases worker assignment
    ProjectWorkerCompanyChangedHandler --> TaskService : releases old company tasks
    PhaseApprovedHandler --> TaskRepository : records phase closure
    Task "1" --> "0..*" Photo : evidence via photoIds
    Document <|-- Photo
    TaskRepository ..> Task : persists
    TaskRepository ..> TaskRecord : reads and writes
```

`Task` dhe `Photo` janë konceptet e modulit C; `Photo` përfaqësohet nga identifikuesi i një dokumenti me kategorinë `PHOTO`, ndërsa skedari ruhet përmes `FileStorage`. Objekti i biznesit `Task` ekspozon `photoIds`; `TaskRecord` ruan edhe `companyMemberId`, i cili lidh detyrën me firmën përgjegjëse edhe kur nuk ka punëtor të caktuar. Detyra `CORRECTION` nis pa firmë dhe mund të merret nga një kompani kur cakton punëtorin. `overdue` nuk ruhet si gjendje: `Task.isOverdue` e llogarit duke krahasuar afatin me datën kalendarike lokale të procesit; pyetjet e dashboard-it e llogarisin me `UTC_DATE()`, ndaj mund të ketë mospërputhje rreth mesnatës mes dy pamjeve. `markPhaseApproved` ruan projeksionin e ngjarjes në të dhënat e modulit `tasks`, që ndalimi i krijimit të detyrave të mbetet pas rinisjes së serverit.

#### DeSCRIPTR

| Pjesa | Përshkrimi i modulit C |
|---|---|
| **S – Gjendjet** | `Task.status` është `TODO`, `IN_PROGRESS` ose `DONE`; `Task.type` është `NORMAL` ose `CORRECTION`. `TaskRecord` mban `companyMemberId` opsional për firmën përgjegjëse; `Task` mban `assigneeId`, ndërsa `TaskRecord` ruan caktimin. Detyra `DONE` ka të paktën një fotografi dëshmuese të verifikuar se i përket projektit. `overdue` është vlerë e llogaritur dhe nuk ndryshon statusin. Faza e aprovuar nuk pranon detyra të reja ose caktime të reja. |
| **C – Bashkëpunimet** | `TaskController` thërret `TasksFacade`, e cila delegon te `TaskService`. Shërbimi përdor `ProjectsFacade.assertProjectRole`, shërbimin e përbashkët të dokumenteve dhe `EventBus`. Pronari/arkitekti lexojnë të gjitha detyrat; kompania kufizohet te detyrat e firmës së vet, punëtori te detyrat e caktuara atij. `CorrectionRequestedHandler` kërkon krijimin e detyrës korrigjuese; `PhaseApprovedHandler` shënon fazën të mbyllur për krijime e caktime të reja; handler-at e anëtarësisë lirojnë caktimet kur punëtori largohet ose transferohet. Moduli A merr `getPhaseTaskSummary`; njoftimet reagojnë ndaj `TaskAssigned` dhe `TaskCompleted`. |
| **R – Përgjegjësitë** | Krijon, cakton dhe përditëson detyrat; liston detyrat e punëtorit dhe të fazës; lejon pamjen e projektit duke bashkuar listat e fazave dhe filtrimin sipas fazës; llogarit `overdue`; jep përmbledhjen për A; ruan lidhjet me fotografitë; handler-i provon të krijojë detyrë `CORRECTION` kur merr `CorrectionRequested`. Dështimi regjistrohet nga `EventBus`, pa riprovim dhe pa e kthyer vendimin e fazës në dështim. |
| **I – Ndërfaqja** | `TasksFacade` ekspozon gjashtë operacionet e përcaktuara në SAD §4.5. Operacionet për `CorrectionRequested` dhe `PhaseApproved` janë trajtim i brendshëm i ngjarjeve, jo metoda të reja të fasadës. |
| **P – Vetitë** | Kompania krijon detyra vetëm për anëtarët WORKER të firmës së vet; detyra lidhet me kompaninë edhe para caktimit. Kompania sheh detyrat e veta; punëtori sheh vetëm detyrat e caktuara atij dhe të lidhura me firmën ku është anëtar aktiv; OWNER/ARCHITECT shohin të gjitha detyrat e projektit. `DONE` kërkon fotografi të ngarkuar që i përket projektit. `overdue = deadline < now && status != DONE`. |
| **T – Kalimet** | `TODO → IN_PROGRESS` nga punëtori i caktuar; `IN_PROGRESS → DONE` kërkon së paku një foto kur përdoret `TaskFilePhotoVerifier` (si në konfigurimin e aplikacionit), e cila verifikohet se i përket projektit; `DONE → IN_PROGRESS` nga kompania kur e rihap. `CorrectionRequested` e nxit handler-in të provojë krijimin e detyrës `CORRECTION/TODO` me afat shtatëditor; dështimi i handler-it regjistrohet dhe nuk riprovohet. `PhaseApproved` e nxit handler-in të ruajë mbylljen e fazës për krijime e caktime të reja; dështimi i tij regjistrohet dhe nuk riprovohet. Kalimet e tjera të statusit refuzohen. |
| **R – Marrëdhëniet** | `Task` i përket një `Phase`, lidhet me një anëtarësi `COMPANY` dhe mund t’i caktohet një `User` me rol `WORKER` të së njëjtës firmë; `Photo` dëshmon punën e detyrës. C thërret D vetëm përmes `ProjectsFacade` dhe reagon ndaj ngjarjeve të A-së e D-së përmes `EventBus`; A thërret C vetëm përmes `TasksFacade`. |

**Vendimet e zbatimit:** `TasksFacade` merr `phaseId`, ndërsa kontrolli i rolit kërkon `projectId`; C e lexon kontekstin e fazës vetëm përmes `TaskRepository`, pa varësi nga kodi i A-së. Afati parazgjedhur i detyrës korrigjuese është shtatë ditë. Pamja e pronarit në nivel projekti përbëhet nga listat e detyrave të fazave, sepse fasada ofron leximin e detyrave për fazë; secila kërkesë kontrollon qasjen e rolit në backend.

`ITasksFacade.Task` nuk përfshin `photoIds` në tipin statik të kthimit; objekti `Task` që kthen shërbimi i ka ato dhe `TaskController` i përfshin në JSON duke serializuar objektin. `companyMemberId` mbetet vetëm në `TaskRecord` dhe nuk dërgohet nga API-ja.

## 2. Niveli i ulët

### 2.1 Lista e paketave
<!-- Owner: A. Every package of the whole system. It must match the repository folders, including projects. -->

Lista përfshin çdo paketë të sistemit. Emrat e klasave janë marrë nga diagramet e §1.1–§1.4, ashtu
siç i ka shkruar secili pronar. Paketat përputhen me folderat e repozitorit: `backend/src/<shtresa>/<moduli>/`,
`frontend/src/...` dhe `database/`.

Përveç klasave, çdo modul i serverit ka dy skedarë lidhës, që nuk janë klasa:
- `presentation/<moduli>/routes.ts` i lidh rrugët `/api/<moduli>/...` me metodat e kontrolluesit.
  `app.ts` i monton.
- `business/<moduli>/index.ts` e krijon fasadën e modulit me varësitë e saj, e eksporton atë dhe
  eksporton funksionin `registerEventHandlers(bus)`, që `app.ts` e thërret një herë në startim.

**Tabela 2.1-a: Paketat e serverit (`backend/src/`)**

| Paketa | Klasat dhe skedarët | Pronari |
|---|---|---|
| rrënja `backend/src` | `server.ts` (lexon `.env` dhe nis serverin), `app.ts` (Express, CORS, rrugët e moduleve, `GET /api/health`, trajtuesi i gabimeve) | Pronësia e skeletit: A; kontributi aktual i kodit bazë dhe autentifikimit: B |
| `presentation/projects` | `ProjectController`, `routes.ts` | D |
| `presentation/phases` | `PhaseController`, `routes.ts` | A |
| `presentation/budget` | `BudgetController`, `ExpenseController`, `routes.ts` | B |
| `presentation/tasks` | `TaskController`, `routes.ts` | C |
| `presentation/dashboard` | `DashboardController`, `routes.ts` (pamja kryesore e projektit) | C |
| `presentation/shared` | `AuthController`, `authRoutes.ts` (kontributi i implementimit: B; përgjegjësia e përbashkët sipas planit: C); `errorHandler.ts`, funksion middleware që i kthen gabimet në kode HTTP (A); `DocumentController` (ngarkimi dhe shkarkimi i dokumenteve), `NotificationController` (B) | A, B, C |
| `business/projects` | `IProjectsFacade`, `ProjectsFacade`, `ProjectService`, `Project`, `ProjectMember`, `Invitation` (TypeScript interfaces); `ProjectRole`, `MembershipStatus`, `InvitationStatus` (union types); `index.ts` | D |
| `business/phases` | `IPhasesFacade`, `PhasesFacade`, `PhaseService`, `Phase`, `PhaseState`, `NotStartedState`, `InProgressState`, `AwaitingApprovalState`, `CorrectionRequestedState`, `ApprovedState`, `PhaseStatus`, `ReviewDecision`, `ProgressReport`, `PhaseReview`, `PhaseDetail`, `ProjectOverview`, `InvalidTransitionError`, `index.ts` | A |
| `business/budget` | `IBudgetFacade`, `BudgetFacade`, `BudgetService`, `BudgetAlertStrategy`, `PercentageAlertStrategy`, `PhaseApprovedHandler`, `PhaseBudget`, `Expense`, `PhaseCostSummary`, `ProjectBudgetSummary`, `index.ts` | B |
| `business/tasks` | `ITasksFacade`, `TasksFacade`, `TaskService`, `TaskFactory`, `Task`, `TaskActorContext`, `TaskFilePhotoVerifier`, `CorrectionRequestedHandler`, `PhaseApprovedHandler`, `ProjectMemberRemovedHandler`, `ProjectWorkerCompanyChangedHandler`, `index.ts` | C |
| `business/dashboard` | `DashboardService` | C |
| `business/shared` | `AuthService`, `AuthError` (B); `EventBus`, `DomainEvent`, `AppError`, `ValidationError`, `ForbiddenError`, `NotFoundError`, `ConflictError` (A); `NotificationService`, `FileStorage` (B) | A, B |
| `data/projects` | `ProjectRepository`, `ProjectMemberRepository`, `InvitationRepository`, `ProjectRecord`, `ProjectMemberRecord`, `InvitationRecord` | D |
| `data/phases` | `PhaseRepository`, `ProgressReportRepository`, `PhaseReviewRepository`, `PhaseRecord`, `ProgressReportRecord`, `PhaseReviewRecord` | A |
| `data/budget` | `BudgetRepository`, `ExpenseRepository`, `PhaseBudgetRecord`, `ExpenseRecord` | B |
| `data/tasks` | `TaskRepository`, `TaskDashboardRepository`, `TaskRecord` | C |
| `data/shared` | `Database` (me `getPool()`), `UserRepository`, `UserRecord`, `LocalFileStorage` (zbaton `FileStorage`), `DocumentRepository`, `NotificationRepository` | B |

Shënime për tabelën:
- **Dy klasa me emrin `PhaseApprovedHandler`**, një në `business/budget` dhe një në `business/tasks`.
  Lejohet, sepse janë në paketa të ndryshme dhe secili modul e regjistron të vetin.
- **Tipet që kalojnë bashkë me fasadat.** `ProjectRole` (D) e përdorin A, B dhe C kur thërrasin
  `assertProjectRole`. `PhaseCostSummary` (B) i kthehet A-së nga `getPhaseCostSummary`. Nga një modul
  tjetër importohen vetëm ndërfaqja `I*Facade`, këto tipe dhe instanca e fasadës nga `index.ts`.
- **`ITasksFacade`** nuk shfaqet në diagramin e §1.4, por e kërkon AGENTS.md §5 dhe e përdor moduli
  A (Figura 1.2-a).

**Rregullat dhe përjashtimet e importit** (si në SAD §3.1):
- Kontrolluesit importojnë kontratat e biznesit dhe `business/shared`; skedarët `routes.ts` gjithashtu ndërtojnë `NotificationRepository`/`LocalFileStorage` për njoftimet dhe dokumentet. Kjo është përjashtim i pranishëm në kod nga rregulli i shtresave.
- `business/<moduli>` importon nga `data/<moduli>` dhe `business/shared`. Nga modulet e tjera merr
  vetëm ato që përmend shënimi i dytë më lart.
- `data/<moduli>` importon vetëm nga `data/shared`.
- `business/shared` dhe `data/shared` nuk importojnë asgjë nga modulet.
- `DashboardService` përdor `TaskDashboardRepository`, i cili lexon me SQL tabela nga disa module
  për ekranin kryesor. Ky read model është përjashtim nga komunikimi ndërmjet moduleve vetëm përmes
  fasadave dhe nga ndarja strikte e paketave të të dhënave.

**Tabela 2.1-b: Paketat e klientit (`frontend/src/`)**

| Paketa | Përmbajtja | Pronari |
|---|---|---|
| rrënja `frontend/src` | `main.tsx`, `router.tsx`, `styles.css` | C |
| `modules/projects` | `routes.tsx` dhe faqet e projekteve | D |
| `modules/phases` | `routes.tsx` dhe faqet e fazave: `ProjectPhasesPage` (lista dhe pamja e projektit), `PhaseDetailPage`, `ProgressReportForm`, `ReportPhotos`, `OwnerDecisionPanel`, `PhaseStatusChip`, `ProjectPicker` | A |
| `modules/budget` | `routes.tsx` dhe faqet e buxhetit | B |
| `modules/tasks` | `routes.tsx` dhe faqet e detyrave | C |
| `modules/calendar` | `routes.tsx`, `CalendarPage`, tipet e ngjarjeve; kalendar mujor/javor/ditor/agjendë që bashkon datat e fazave, afatet e detyrave dhe shpenzimet, plus ngjarje manuale | B |
| `shared` | `components/AppShell.tsx`, `pages/DashboardPage.tsx`, `pages/ModulePreviewPage.tsx`, `i18n.ts`, klienti i API-së (C); `pages/AuthPage.tsx`, `pages/SettingsPage.tsx`, `components/NotificationBell.tsx`, `theme.ts` (B); `components/GlobalSearch.tsx` (D) | C, B, D |
| `locales/sq`, `locales/en` | `common.json` (C) dhe një skedar për çdo modul/faqe: `projects.json` (D), `phases.json` (A), `budget.json` (B), `tasks.json` (C), `calendar.json` (B) | secili për skedarin e vet |

`CalendarPage` nuk ka fasadë ose API të vetën. Ajo lexon projektet, fazat, anëtarët, detyrat dhe
shpenzimet përmes endpoint-eve ekzistuese; ngjarjet manuale ruhen në `localStorage` sipas përdoruesit
dhe nuk sinkronizohen me serverin. Kujtesat janë metadata të ngjarjes dhe nuk dërgojnë njoftime.

Për autentifikimin, plani i përbashkët cakton përgjegjësinë te C; shënimet për kontributin e B
regjistrojnë implementimin që gjendet në kod, jo ndryshim të pronësisë së punës.

**Tabela 2.1-c: Databaza (`database/`)**

| Paketa | Përmbajtja | Pronari |
|---|---|---|
| `database/migrations` | Një skript SQL për çdo ndryshim, me emrin `YYYYMMDD_HHMM_<moduli>_<çka>.sql`. Në `main` janë 13 skripta, nga `20261213_1617_shared_create_users.sql` deri te `20261219_0145_tasks_company_scope.sql`; i ekzekuton `npm run db:migrate`, ndërsa të dhënat demo i ngarkon `npm run db:seed` (B). | secili për tabelat e veta (`database/README.md`) |
| `database/seed` | të dhënat për demonstrim | B |

Tabelat e modulit A janë `phases`, `progress_reports` dhe `phase_reviews`, si në `database/README.md`.
A shton edhe `progress_report_photos`, lidhjen mes raportit dhe fotove (§1.2). Kolona e renditjes së
fazës quhet `sort_order`, sepse `order` është fjalë e rezervuar në SQL; `PhaseRepository` e kthen si
fushën `order` të `PhaseRecord`. `progress_report_photos.photo_id` nuk ka çelës të huaj drejt
`documents` (tabelë e B-së); në vend të tij, `PhaseService` e kontrollon çdo foto me
`FileStorage.assertBelongsToProject` para ruajtjes.

**Pikat e hapura.** Secila duhet mbyllur para se të kodohen modulet që i prek.

| # | Pika | Kush vendos | Gjendja (19 Dhjetor) |
|---|---|---|---|
| 1 | **Si e merr çdo modul thirrësin.** `AuthService.getCurrentUserId(token)` kërkon tokenin, dhe tokenin e ka vetëm kontrolluesi. | i gjithë ekipi | A, B dhe D: kontrolluesi e merr thirrësin nga tokeni dhe ia jep shërbimit si `actorId` (§1.1, §1.2). C: `TaskController` e merr nga tokeni dhe e vendos në `TaskActorContext` gjatë kërkesës. E zgjidhur. |
| 2 | **Si e marrin B dhe C `projectId`-në e një faze** për `assertProjectRole`, pa e thirrur A. Propozimi i A: e lexojnë `project_id` nga tabela `phases`, vetëm për lexim. Atëherë kolonat `phases.id` dhe `phases.project_id` bëhen kontratë e përbashkët. | A, B, C | B e lexon kontekstin vetëm për lexim përmes `BudgetRepository.findPhaseContext`; C e bën përmes `TaskRepository`. |
| 3 | **Ku qëndron `FileStorage`.** Draftet e hershme e listonin vetëm te `data/shared`, ndërsa ndërfaqja e kodit është te `business/shared` dhe zbatimi te `data/shared`. Gjithashtu duhej verifikuar që `photoIds` i përkasin projektit. | B, C | E zgjidhur. Ndërfaqja `FileStorage` është te `business/shared` dhe zbatimi `LocalFileStorage` te `data/shared` (B). Metoda `assertBelongsToProject(documentId, projectId, category)` kontrollon dokumentin: B e përdor për faturat, A te `addProgressReport` dhe C te `updateStatus`. `Document` dhe `Photo` janë rreshta të tabelës `documents`, të përfaqësuar nga `StoredDocument` te `business/shared/FileStorage.ts`; fotoja është dokument me `category = PHOTO`. |
| 4 | **Çka kthen `getPhaseCostSummary` për një fazë që ende s'ka buxhet.** `getProjectOverview` e thërret për çdo fazë. | B | E zgjidhur nga B: `planned = 0`, `spent` është shuma reale e shpenzimeve, `remaining = planned - spent`, dhe `status = WITHIN_BUDGET` kur plani është zero. Shpenzimet e reja gjithsesi kërkojnë buxhet `OPEN`. |
| 5 | **Eksporti i fasadave.** A pret që `index.ts` i çdo moduli ta eksportojë instancën e fasadës: `projectsFacade`, `budgetFacade`, `tasksFacade` (§4.2). | i gjithë ekipi | E zgjidhur. Të tri fasadat eksportohen dhe A i përdor te `business/phases/index.ts` (§4.2); stub-et e përkohshme u fshinë. |

### 2.2 Specifikimet e operacioneve (op-specs)
<!-- At least one class per module. One row per operation. -->

#### PhaseService
<!-- Owner: A -->

`PhaseService` i kontrollon vetë para-kushtet, me radhën e numëruar. Kur njëri nuk plotësohet, hedh
gabimin që shkruhet në kllapa dhe asgjë nuk ndryshon. "Roli R" do të thotë që
`assertProjectRole(projectId, actorId, [R])` kalon për projektin e fazës. "Çdo rol" do të thotë
`OWNER`, `COMPANY`, `ARCHITECT` ose `WORKER`. Gabimet dhe kodet HTTP janë te §1.2 (I).

| Operacioni | Sintaksa | Para-kusht | Pas-kusht |
|---|---|---|---|
| Krijo fazë | `createPhase(actorId, projectId, name, order, plannedStart, plannedEnd): Phase` | 1. projekti ekziston (`NotFoundError`) dhe thirrësi ka rolin `COMPANY` në të (`ForbiddenError`); 2. `name` nuk është bosh, `order` është numër i plotë ≥ 1 dhe `plannedStart` ≤ `plannedEnd` (`ValidationError`) | Ekziston një fazë e re e projektit, me `status = NOT_STARTED` dhe me të dhënat e dhëna; kthehet me `id` të ri. Nuk publikohet asnjë ngjarje. |
| Fillo fazën | `startPhase(actorId, phaseId): Phase` | 1. faza ekziston (`NotFoundError`); 2. roli `COMPANY` (`ForbiddenError`); 3. gjendja është `NOT_STARTED` (`InvalidTransitionError`) | `status = IN_PROGRESS`; fazat e tjera nuk ndryshojnë; kthehet faza. Nëse gjendja ndryshoi ndërkohë nga një kërkesë tjetër, hidhet `ConflictError` dhe asgjë nuk ruhet. |
| Shto raport progresi | `addProgressReport(actorId, phaseId, description, photoIds): ProgressReport` | 1. faza ekziston (`NotFoundError`); 2. roli `COMPANY` (`ForbiddenError`); 3. gjendja është `IN_PROGRESS` ose `CORRECTION_REQUESTED` (`InvalidTransitionError`); 4. `description` nuk është bosh dhe çdo `photoId` është foto e ngarkuar në këtë projekt (`ValidationError`) | Ekziston një raport i ri me `authorId = actorId`, `createdAt` = koha e serverit dhe një lidhje për çdo foto. Gjendja e fazës nuk ndryshon. Nuk publikohet asnjë ngjarje. |
| Dorëzo për aprovim | `submitForApproval(actorId, phaseId): Phase` | 1. faza ekziston (`NotFoundError`); 2. roli `COMPANY` (`ForbiddenError`); 3. gjendja është `IN_PROGRESS` ose `CORRECTION_REQUESTED` (`InvalidTransitionError`); 4. `getPhaseTaskSummary(phaseId).open = 0` (`ConflictError`) | `status = AWAITING_APPROVAL`. Pasi ruhet, publikohet `PhaseSubmitted {phaseId, projectId}`; kthehet faza. Nëse gjendja ndryshoi ndërkohë: `ConflictError`, pa ruajtje dhe pa ngjarje. |
| Aprovo fazën | `approvePhase(actorId, phaseId, comment?): PhaseReview` | 1. faza ekziston (`NotFoundError`); 2. roli `OWNER` (`ForbiddenError`); 3. gjendja është `AWAITING_APPROVAL` (`InvalidTransitionError`) | Në një transaksion: `status = APPROVED` dhe ekziston vendimi i ri `{decision: APPROVED, comment (tekst bosh kur pronari nuk shkruan koment), decidedBy: actorId, decidedAt: tani}`. Pastaj publikohet `PhaseApproved {phaseId, projectId, ownerId: actorId}`. Kthehet vendimi. Nëse gjendja ndryshoi ndërkohë: `ConflictError`, asgjë nuk ruhet. |
| Kërko korrigjim | `requestCorrection(actorId, phaseId, comment): PhaseReview` | 1. faza ekziston (`NotFoundError`); 2. roli `OWNER` (`ForbiddenError`); 3. `comment` nuk është bosh (`ValidationError`); 4. gjendja është `AWAITING_APPROVAL` (`InvalidTransitionError`) | Në një transaksion: `status = CORRECTION_REQUESTED` dhe ekziston vendimi i ri me `decision: CORRECTION_REQUESTED`, komentin, `decidedBy` dhe `decidedAt`. Pastaj publikohet `CorrectionRequested {phaseId, projectId, comment}`. `EventBus.publish` pret handler-at, por i kap dhe i regjistron dështimet; kërkesa kthen vendimin edhe nëse krijimi i detyrës korrigjuese dështon. Nëse gjendja ndryshoi ndërkohë: `ConflictError`, asgjë nuk ruhet. |
| Detajet e fazës | `getPhaseDetail(actorId, phaseId): PhaseDetail` | 1. faza ekziston (`NotFoundError`); 2. çdo rol (`ForbiddenError`) | Kthehet `PhaseDetail`: faza; raportet me `photoIds`, nga më i riu; vendimet, nga më i riu; përmbledhja e detyrave nga C; `costs` nga B vetëm kur `canSeeCosts` kthen `true`, përndryshe `null`. Asgjë nuk ndryshon. |
| Pamja e projektit | `getProjectOverview(actorId, projectId): ProjectOverview` | 1. projekti ekziston (`NotFoundError`) dhe thirrësi ka çdo rol në të (`ForbiddenError`) | Kthehen të gjitha fazat e projektit sipas `order` (lista është bosh kur projekti s'ka faza), secila me përmbledhjen e detyrave dhe me `costs` si te detajet. Asgjë nuk ndryshon. |

Pas çdo operacioni vlejnë edhe këto rregulla:
- Çdo fazë është në njërën nga pesë vlerat e `PhaseStatus` dhe ka arritur aty vetëm me kalimet e
  §1.2 (T).
- Asnjë rresht i `phase_reviews` nuk ndryshohet ose fshihet.
- Ngjarja publikohet vetëm për një ndryshim që është ruajtur.

#### ProjectService
<!-- Owner: D -->

| Operacioni | Sintaksa | Para-kusht | Pas-kusht |
|---|---|---|---|
| Kontrollo krijimin | `canCreateProject(userId): boolean` | Përdoruesi është i autentikuar | Kthen `true` për pronar aktiv ose llogari pa anëtarësi dhe pa ftesa të hapura; të tjerëve u refuzohet krijimi. |
| Krijo projekt | `createProject(actorId, name, address, municipality, plannedEndDate): Project` | Kontrolluesi ka verifikuar JWT dhe ka dhënë `actorId`; `canCreateProject(actorId)` është true; fushat nuk janë bosh dhe data është ISO e sotme ose e ardhshme | Krijohet projekti me `startDate` të ditës aktuale; `actorId` krijohet si `OWNER/ACTIVE`. |
| Fto anëtar | `inviteMember(actorId, projectId, email, role, companyMemberId?): Invitation` | Pronari fton `COMPANY`/`ARCHITECT` ose `WORKER` për kompani aktive; kompania fton vetëm `WORKER` të vet; email-i i përket llogarisë ekzistuese dhe përdoruesi nuk është anëtar aktiv | Krijohet ftesa `INVITED`; punëtori ruan kompaninë sponsorizuese dhe pas pranimit krijohet si `WORKER` me atë `companyMemberId`. |
| Cakto firmën | `assignWorkerToCompany(actorId, projectId, workerMemberId, companyMemberId): void` | Thirrësi është pronar aktiv; anëtari i punëtorit dhe i kompanisë janë aktive dhe i përkasin të njëjtit projekt | Përditësohet `companyMemberId` i punëtorit; refuzohet nëse anëtarësitë kanë ndryshuar. |
| Prano ftesën | `acceptInvitation(actorId, invitationId): ProjectMember` | Ftesa ekziston; `actorId` përputhet me të ftuarin; ftesa është `INVITED` dhe e papranuar | Në një transaksion ftesa shënohet me `acceptedAt`, krijohet anëtarësia `ACTIVE` me rolin e ftesës dhe ftesat e tjera të hapura të të njëjtit përdorues për këtë projekt kalojnë në `REVOKED`; pas commit-it publikohet `ProjectMemberAdded(projectId, ownerId, userId, role)`. |
| Tërhiq ftesën | `revokeInvitation(actorId, invitationId): void` | Ftesa ekziston; `actorId` është pronar aktiv ose kompania sponsorizuese; ftesa është `INVITED` dhe e papranuar | Ftesa kalon kushtimisht në `REVOKED`; i ftuari nuk fiton qasje. |
| Largo anëtarin | `removeMember(actorId, projectId, memberId): void` | Projekti ekziston; `actorId` është pronari aktiv; anëtari i synuar ekziston në projekt, është `ACTIVE` dhe nuk është pronari; nëse është `COMPANY`, nuk ka punëtorë aktivë me `companyMemberId` të asaj kompanie | Anëtarësia kalon kushtimisht në `REMOVED`; kontrolli i radhës përmes `assertProjectRole` refuzohet. |
| Listo projektet e mia | `listMyProjects(userId): Project[]` | Përdoruesi i kyçur përputhet me `userId` | Kthehen vetëm projektet me anëtarësi `ACTIVE` për atë përdorues; të dhënat nuk ndryshojnë. |
| Listo ftesat e mia | `listMyInvitations(userId): Invitation[]` | Përdoruesi i kyçur përputhet me `userId` | Kthehen vetëm ftesat `INVITED` pa `acceptedAt` për atë përdorues; të dhënat nuk ndryshojnë. |
| Listo anëtarët | `listProjectMembers(actorId, projectId): ProjectMember[]` | Projekti ekziston; `actorId` është anëtar aktiv i projektit | OWNER/ARCHITECT shohin ekipin; COMPANY sheh veten dhe punëtorët e vet; WORKER sheh veten dhe kompaninë e vet; të dhënat nuk ndryshojnë. |
| Kontrollo qasjen | `assertProjectRole(projectId, userId, roles): Promise<void>` | Projekti ekziston; `roles` përmban të paktën një rol të vlefshëm | Premtimi përfundon vetëm nëse `userId` është anëtar `ACTIVE` me një nga rolet e kërkuara; projekti i munguar jep `NotFoundError`, ndërsa anëtarësia ose roli i palejuar jep `ForbiddenError`. |

#### BudgetService
<!-- Owner: B -->

| Operacioni | Sintaksa | Para-kusht | Pas-kusht |
|---|---|---|---|
| Cakto buxhetin e fazës | `setPhaseBudget(actorId, phaseId, amountCents): PhaseBudget` | `actorId` është pronari i projektit; faza ekziston dhe nuk është aprovuar; `amountCents` është numër i plotë pozitiv brenda kufirit `INT`; buxheti ekzistues, nëse ka, është `OPEN` | Krijohet buxheti `OPEN` nëse mungon, përndryshe përditësohet `plannedAmountCents`; buxheti `CLOSED` nuk ndryshohet. |
| Regjistro shpenzim | `recordExpense(actorId, phaseId, amountCents, category, date, description, invoiceId?): Expense` | `actorId` është kompania e projektit; faza ka buxhet `OPEN`; `amountCents` është numër i plotë pozitiv brenda kufirit `INT`; kategoria është jo bosh dhe deri në 120 karaktere; data është datë kalendarike `YYYY-MM-DD`; përshkrimi nuk është bosh; fatura, nëse jepet, është dokument i tipit `INVOICE` në të njëjtin projekt | Ruhet shpenzimi në `RECORDED`; publikohet `ExpenseRecorded`; publikohet `BudgetThresholdReached` për çdo prag të kaluar nga 80% ose 100%. |
| Konfirmo shpenzimin | `confirmExpense(actorId, expenseId): Expense` | `actorId` është pronari; shpenzimi ekziston dhe është `RECORDED` | Ruhet statusi `CONFIRMED`; nuk ndryshojnë shuma dhe lidhja me fazën. |
| Kundërshto shpenzimin | `disputeExpense(actorId, expenseId, reason): Expense` | `actorId` është pronari; shpenzimi ekziston dhe është `RECORDED`; `reason` nuk është bosh | Ruhet statusi `DISPUTED` dhe arsyeja; publikohet `ExpenseDisputed`. |
| Korrigjo shpenzimin | `correctExpense(actorId, expenseId, amountCents, category, date, description, invoiceId?): Expense` | `actorId` është kompania; shpenzimi ekziston dhe është `DISPUTED`; buxheti i fazës është `OPEN`; shuma është numër i plotë pozitiv brenda kufirit `INT`; kategoria është jo bosh dhe deri në 120 karaktere; data është datë kalendarike `YYYY-MM-DD`; përshkrimi nuk është bosh; fatura e re, nëse jepet, është dokument i tipit `INVOICE` në të njëjtin projekt | Përditësohen të dhënat dhe statusi kthehet në `RECORDED`; nëse nuk jepet faturë e re, ruhet lidhja ekzistuese; publikohet `ExpenseRecorded`; llogaritet totali i ri dhe publikohen sinjalet e pragjeve që kalohen. |
| Listo shpenzimet | `listExpenses(actorId, projectId): Expense[]` | `actorId` është pronari ose kompania e projektit | Kthehen shpenzimet e projektit pa ndryshuar të dhënat; punëtorëve u refuzohet qasja. |
| Merr përmbledhjen e kostos së fazës | `getPhaseCostSummaryForUser(actorId, phaseId): PhaseCostSummary` | Faza ekziston; `actorId` është pronari ose kompania e projektit | Kthehet `{ planned, spent, remaining, status }`, ku `spent` është shuma e `amountCents`, `remaining = planned - spent`, dhe `status` llogaritet nga raporti; të dhënat nuk ndryshojnë. |
| Merr përmbledhjen e buxhetit të projektit | `getProjectBudgetSummary(actorId, projectId): ProjectBudgetSummary` | `actorId` është pronari ose kompania e projektit | Kthehen totalet dhe një rresht për çdo fazë, edhe kur faza nuk ka buxhet (me plan zero), si dhe totalet sipas kategorisë; të dhënat nuk ndryshojnë dhe qasja e punëtorëve refuzohet. |
| Mbyll buxhetin e fazës | `closePhaseBudget(phaseId): void` *(e brendshme)* | Është marrë `PhaseApproved` me `phaseId` të vlefshëm | Buxheti ekzistues kalon në `CLOSED`; buxheti i mbyllur mbetet i mbyllur. Pas kësaj, regjistrimi dhe korrigjimi i shpenzimeve refuzohen. |

#### TaskService
<!-- Owner: C -->

| Operacioni | Sintaksa | Para-kusht | Pas-kusht |
|---|---|---|---|
| Krijo detyrë | `createTask(phaseId, title, description, deadline, assigneeId?): Task` | Thirrësi është `COMPANY`; faza nuk është e aprovuar/mbyllur; nëse caktohet punëtor, ai është anëtar aktiv `WORKER` i kompanisë thirrëse në projekt | Ruhet detyra `NORMAL/TODO` me `companyMemberId`; publikohet `TaskAssigned` nëse ka `assigneeId` |
| Cakto punëtor | `assignTask(taskId, workerId): void` | Detyra ekziston dhe i përket firmës thirrëse; thirrësi është `COMPANY`; punëtori është anëtar aktiv `WORKER` i së njëjtës firmë në projekt | Ruhet caktimi i punëtorit dhe firma përgjegjëse; publikohet `TaskAssigned(taskId, workerId)` |
| Ndrysho statusin | `updateStatus(taskId, status, photoIds?): void` | Detyra ekziston; thirrësi është punëtori i caktuar me lidhje aktive me firmën e detyrës ose `COMPANY` përgjegjëse; kalimi lejohet; për `DONE` ekziston së paku një foto e ngarkuar | Ruhet statusi dhe lidhja me fotot; për `DONE` publikohet `TaskCompleted(taskId, phaseId)` |
| Listo detyrat e mia | `getMyTasks(workerId): Task[]` | `workerId` i përket përdoruesit të kyçur | Kthehen vetëm detyrat e caktuara atij punëtori, sipas afatit në rritje; `overdue` llogaritet gjatë leximit |
| Përmbledh detyrat e fazës | `getPhaseTaskSummary(phaseId): { total, done, open, overdue }` | Faza ekziston; kur thirret nga `TaskController` (ka `actorId` në `TaskActorContext`), thirrësi është anëtar aktiv i projektit (`ForbiddenError`). Thirrjet e brendshme nga A nuk kanë `actorId`, sepse A e ka kontrolluar rolin vetë | Kthehen numri total, të përfunduara, të hapura dhe të vonuara; përdoret nga A për dorëzimin dhe pamjen e fazës |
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

`index.ts` krijon dhe eksporton `projectsFacade`, hyrjen e vetme publike të modulit `projects`;
`ProjectsFacade` zbaton `IProjectsFacade` dhe delegon njëmbëdhjetë operacionet te `ProjectService`, pa mbajtur rregulla biznesi ose qasje
drejtpërdrejt në databazë. `ProjectController` e përdor për rrugët e projektit dhe të anëtarësisë;
modulet A, B dhe C e përdorin vetëm për `assertProjectRole(projectId, userId, roles): Promise<void>`.

Për operacionet që veprojnë në emër të përdoruesit, kontrolluesi verifikon tokenin përmes
`AuthService.getCurrentUserId(token)` dhe kalon `actorId` si parametrin e parë të fasadës. Kështu
shërbimi nuk varet nga tokeni ose nga kontekst i fshehur. `assertProjectRole` kthen `Promise<void>`,
sepse kontrollon anëtarësinë në databazë; thirrësit duhet ta presin me `await` para se të vazhdojnë.
Klasat `ProjectService`, repozitoret dhe logjika e gjendjeve mbeten të fshehura nga modulet e jashtme.

### 4.2 Facade: PhasesFacade
<!-- Owner: A -->

**Problemi.** Brenda modulit A ka rreth 20 klasa: shërbimi, faza, gjendjet, repozitorët dhe tipet.
Kush e përdor modulin nuk duhet t'i njohë ato, dhe ndryshimet brenda nuk duhet ta prekin atë.

**Zgjidhja.** `PhasesFacade` është dera e vetme e modulit. Pjesëmarrësit e modelit:

| Roli në modelin Facade | Klasa në NdërtoKS |
|---|---|
| Facade | `PhasesFacade`, që zbaton `IPhasesFacade` |
| Klasat e nënsistemit | `PhaseService`, `Phase` dhe klasat e gjendjes, 3 repozitorët |
| Klienti | `PhaseController` |

**Ku në kod:** `backend/src/business/phases/IPhasesFacade.ts` dhe `PhasesFacade.ts`.

**Si funksionon.** Çdo metodë ia jep thirrjen `PhaseService` një me një, pa rregulla të veta:

```ts
export class PhasesFacade implements IPhasesFacade {
  public constructor(private readonly service: PhaseService) {}

  public submitForApproval(actorId: number, phaseId: number): Promise<Phase> {
    return this.service.submitForApproval(actorId, phaseId);
  }
  // 7 metodat e tjera njësoj
}
```

**Pse ia vlen, edhe pse vetëm delegon:**
- `IPhasesFacade` është kontrata e ngrirë e modulit (AGENTS.md §5). `PhaseService` mund të ndryshojë
  brenda pa e prekur kontrolluesin.
- Të katër modulet kanë të njëjtën formë: kontrolluesi → fasada → shërbimi. Është i njëjti rol që ka
  `Irrigator` në AquaLush.
- Sot asnjë modul tjetër nuk e thërret `PhasesFacade`. Kjo është me qëllim: A i thërret B dhe C, ndaj
  B dhe C mësojnë për fazat vetëm përmes ngjarjeve, dhe kështu nuk krijohet rreth varësish.

**Thirrësi (`actorId`).** `PhaseController` e lexon tokenin nga kreu `Authorization: Bearer <token>`,
thërret `AuthService.getCurrentUserId(token)` dhe ia jep `actorId`-në fasadës si parametrin e parë.
Kur kreu mungon ose `getCurrentUserId` dështon, kontrolluesi kthen 401 vetë.
Thirrësi kalon si parametër, për dy arsye:
- `AuthService` ka nevojë për tokenin, dhe tokeni ekziston vetëm në shtresën e prezantimit. Shtresa e
  biznesit nuk e njeh HTTP-në.
- Testet mund ta thërrasin shërbimin me çfarëdo `actorId`, pa token.

Edhe D e merr thirrësin si `actorId` (§4.1); gjendja e modulit C dhe B është te pika e hapur 1 (§2.1).

**Ku krijohet.** Në `business/phases/index.ts`, një herë, në startim:

```ts
export const phasesFacade: IPhasesFacade = new PhasesFacade(
  new PhaseService(
    new PhaseRepository(),
    new ProgressReportRepository(),
    new PhaseReviewRepository(),
    projectsFacade, // nga business/projects/index.ts
    tasksFacade,    // nga business/tasks/index.ts
    budgetFacade,   // nga business/budget/index.ts
    new LocalFileStorage(), // nga data/shared, kontrolli i fotove (B)
    EventBus.getInstance(),
  ),
);

export function registerEventHandlers(bus: EventBus): void {
  // A publikon ngjarje, por nuk abonohet në asnjë.
}
```

Të tri fasadat janë ato të vërtetat: `projectsFacade` (D), `tasksFacade` (C) dhe `budgetFacade` (B).
Gjatë zhvillimit, para se C dhe B t'i eksportonin fasadat e tyre, në vend të tyre ishin dy stub-e të
përkohshme në `business/phases/stubs/` me vlera fikse: `TasksFacadeStub` zbatonte `ITasksFacade`, ndërsa
`BudgetFacadeStub` mbante përkohësisht tipin `PhaseCostSummary` dhe një ndërfaqe të vogël
`PhaseCostSource`, sepse B ende nuk e kishte `IBudgetFacade`. Për C ndryshoi vetëm `index.ts`. Për B
ndryshuan edhe importet e tipit (`PhaseService`, `PhaseDetail`, `ProjectOverview`), por jo logjika e
`PhaseService`. Pastaj stub-et u fshinë. Kjo tregon vlerën e Facade: `PhaseService` njeh vetëm
ndërfaqet, jo klasat që i zbatojnë.

### 4.3 Facade: BudgetFacade
<!-- Owner: B -->

`BudgetFacade` është hyrja e vetme publike e modulit `budget` dhe zbaton `IBudgetFacade`. Ajo
delegon operacionet e SAD §4.4 te `BudgetService`, pa mbajtur rregulla biznesi ose qasje direkte
në databazë. `BudgetController` dhe `ExpenseController` e përdorin për API-në e modulit; moduli A
thërret vetëm `getPhaseCostSummary(phaseId)`. Klasat e tjera dhe repozitorët mbeten të fshehur nga
modulet e jashtme.

### 4.4 Facade: TasksFacade
<!-- Owner: C -->

`TasksFacade` është pika e vetme publike e modulit `tasks`. Ajo ofron gjashtë operacionet e SAD §4.5 dhe delegon te `TaskService`; nuk përmban rregulla të statusit, qasje direkte në databazë ose logjikë të ngjarjeve. `TaskController` e përdor fasadën për rrugët `/api/tasks/...`, ndërsa A e përdor drejtpërdrejt për `getPhaseTaskSummary(phaseId)`. Modulet e tjera nuk importojnë `TaskService`, `TaskFactory`, handler-at ose `TaskRepository`.

### 4.5 Observer dhe Singleton (EventBus)
<!-- Owner: A -->

**Problemi.** Kur pronari e aprovon fazën, B duhet ta mbyllë buxhetin, C duhet ta mbyllë fazën për
detyra të reja, dhe njoftimet duhet t'i tregojnë kompanisë. Po ta thërriste A secilin drejtpërdrejt,
A do të varej nga të gjithë. B dhe C tashmë thirren nga A, kështu që do të krijoheshin rrathë.

**Zgjidhja: Observer.** A vetëm njofton "faza u aprovua". Kush interesohet, abonohet paraprakisht dhe
reagon vetë.

| Roli në modelin Observer | Klasa në NdërtoKS |
|---|---|
| Ndërmjetësi i ngjarjeve | `EventBus` |
| Publikuesit | `ProjectService` (D), `PhaseService` (A), `BudgetService` (B), `TaskService` (C) |
| Vëzhguesit (observers) | `PhaseApprovedHandler` (B), `CorrectionRequestedHandler` dhe `PhaseApprovedHandler` (C), `NotificationService` (B) |
| Ngjarja | një vlerë e tipit `DomainEvent` |

**Ku në kod:** `backend/src/business/shared/EventBus.ts` dhe `DomainEvent.ts`.

**Ndërfaqja.** `publish` dhe `subscribe` janë të njëjta me kutitë `EventBus` te diagramet e §1.1, §1.3
dhe §1.4; `getInstance` është te Figura 1.2-a.

| Metoda | Çka bën |
|---|---|
| `getInstance(): EventBus` (statike) | Kthen të vetmen instancë; e krijon në thirrjen e parë. |
| `subscribe(eventType, handler): void` | Regjistron një handler për një lloj ngjarjeje. Thirret vetëm në startim. |
| `publish(event): Promise<void>` | Ia jep ngjarjen çdo handler-i të regjistruar për `event.type`. |

**Ngjarjet.** Emrat dhe të dhënat janë ato të katalogut të ngjarjeve (plani, `01-modules.md`), plus
fusha `type`:

```ts
export type DomainEvent =
  | { type: "ProjectInvitationCreated"; projectId: number; invitationId: number; inviteeId: number; role: "COMPANY" | "ARCHITECT" | "WORKER" }
  | { type: "ProjectMemberAdded"; projectId: number; ownerId: number; userId: number; role: "COMPANY" | "ARCHITECT" | "WORKER" }
  | { type: "ProjectMemberRemoved"; projectId: number; memberId: number; userId: number; role: "COMPANY" | "ARCHITECT" | "WORKER" }
  | { type: "ProjectWorkerCompanyChanged"; projectId: number; workerId: number; fromCompanyMemberId: number | null; toCompanyMemberId: number }
  | { type: "PhaseSubmitted"; phaseId: number; projectId: number }
  | { type: "PhaseApproved"; phaseId: number; projectId: number; ownerId: number }
  | { type: "CorrectionRequested"; phaseId: number; projectId: number; comment: string }
  | { type: "ExpenseRecorded"; expenseId: number; phaseId: number; amountCents: number }
  | { type: "ExpenseDisputed"; expenseId: number; reason: string }
  | { type: "BudgetThresholdReached"; phaseId: number; percent: 80 | 100 }
  | { type: "TaskAssigned"; taskId: number; workerId: number }
  | { type: "TaskCompleted"; taskId: number; phaseId: number };
```

Roli shkruhet si tekst dhe jo si `ProjectRole`, sepse `business/shared` nuk importon nga modulet.

**Si dërgohen ngjarjet:**
1. **Menjëherë, në të njëjtin proces.** `publish` i thërret handler-at një nga një dhe pret (`await`)
   secilin. Kur handler-i i C-së përfundon me sukses, detyra korrigjuese krijohet para se kërkesa e
   pronarit të kthehet. Nëse handler-i dështon, gabimi regjistrohet dhe detyra mund të mos krijohet.
2. **`publish` nuk hedh kurrë gabim.** Kur një handler dështon, gabimi shkruhet në log
   (`console.error`) dhe handler-at e tjerë vazhdojnë. Publikuesi e ka ruajtur ndryshimin para se ta
   publikojë (§1.2 P), dhe një vendim i ruajtur nuk duhet t'i kthehet pronarit si gabim.
3. **Handler-at nuk varen nga njëri-tjetri.** Radha mes moduleve varet nga radha e regjistrimit dhe
   nuk garantohet.
4. **Kufizim i pranuar:** ngjarjet nuk ruhen në databazë. Nëse një handler dështon, ai reagim humbet,
   p.sh. buxheti mbetet `OPEN`, dhe mbetet vetëm shënimi në log. Për këtë projekt mjafton; një radhë e
   qëndrueshme ngjarjesh del jashtë qëllimit.

```ts
type EventType = DomainEvent["type"];
type Handler = (event: DomainEvent) => Promise<void> | void;

export class EventBus {
  private static instance: EventBus | undefined;
  private readonly handlers = new Map<EventType, Handler[]>();

  private constructor() {}

  public static getInstance(): EventBus {
    if (!EventBus.instance) EventBus.instance = new EventBus();
    return EventBus.instance;
  }

  public subscribe<T extends EventType>(
    eventType: T,
    handler: (event: Extract<DomainEvent, { type: T }>) => Promise<void> | void,
  ): void {
    const list = this.handlers.get(eventType) ?? [];
    list.push(handler as Handler);
    this.handlers.set(eventType, list);
  }

  public async publish(event: DomainEvent): Promise<void> {
    for (const handler of this.handlers.get(event.type) ?? []) {
      try {
        await handler(event);
      } catch (error) {
        console.error(`EventBus: handler for ${event.type} failed`, error);
      }
    }
  }
}
```

**Abonimet në startim.** `app.ts` e merr `EventBus.getInstance()` dhe thërret `registerEventHandlers(bus)`
të çdo moduli. `NotificationService` (B) abonohet në të njëjtën mënyrë.

| Ngjarja | Publikuesi | Abonentët |
|---|---|---|
| `ProjectInvitationCreated` | D | `NotificationService` |
| `ProjectMemberAdded` | D | `NotificationService` |
| `ProjectMemberRemoved` | D | `ProjectMemberRemovedHandler` (C) |
| `ProjectWorkerCompanyChanged` | D | `ProjectWorkerCompanyChangedHandler` (C) |
| `PhaseSubmitted` | A | `NotificationService` |
| `PhaseApproved` | A | `PhaseApprovedHandler` (B), `PhaseApprovedHandler` (C), `NotificationService` |
| `CorrectionRequested` | A | `CorrectionRequestedHandler` (C), `NotificationService` |
| `ExpenseRecorded` | B | `NotificationService` |
| `ExpenseDisputed` | B | `NotificationService` |
| `BudgetThresholdReached` | B | `NotificationService` |
| `TaskAssigned` | C | `NotificationService` |
| `TaskCompleted` | C | `NotificationService` |

`NotificationService` njofton vetëm rolin `OWNER` për `PhaseSubmitted`; për `TaskCompleted` njofton
rolet `OWNER` dhe `COMPANY`. `ProjectMemberRemoved` dhe `ProjectWorkerCompanyChanged` kanë abonentë
te C për caktimet e detyrave, por nuk krijojnë njoftime.

**Figura 4.5: Një ngjarje, tre reagime (`PhaseApproved`)**

```mermaid
sequenceDiagram
    participant S as PhaseService (A)
    participant Bus as EventBus
    participant HB as PhaseApprovedHandler (B)
    participant HC as PhaseApprovedHandler (C)
    participant N as NotificationService
    S->>Bus: publish(PhaseApproved {phaseId, projectId, ownerId})
    Bus->>HB: handle(event)
    HB-->>Bus: buxheti i fazës bëhet CLOSED
    Bus->>HC: handle(event)
    HC-->>Bus: faza mbyllet për detyra të reja
    Bus->>N: handle(event)
    N-->>Bus: kompania njoftohet
    Bus-->>S: kthehet, edhe nëse një handler dështoi
```

**Singleton.** `EventBus` ka konstruktor privat dhe metodën statike `getInstance()`, prandaj ekziston
vetëm një instancë. Kjo është e domosdoshme: po të kishte dy instanca, një handler i regjistruar në
njërën nuk do t'i merrte ngjarjet e publikuara në tjetrën.
- `getInstance()` thirret vetëm aty ku ndërtohen objektet: te `app.ts` (për regjistrimin) dhe te
  `business/<moduli>/index.ts` (për ndërtimin e shërbimeve).
- Shërbimet e marrin `EventBus`-in në konstruktor (Figura 1.2-a: `-bus: EventBus`). Kështu testet
  mund t'u japin një `EventBus` të rremë.
- Sistemi ka edhe një Singleton tjetër: `Database.getPool()` (B), një grup i vetëm lidhjesh me MySQL.

### 4.6 State: cikli i jetës së fazës
<!-- Owner: A -->

**Problemi.** Faza ka 5 gjendje dhe 5 kalime të lejuara, dhe çdo veprim lejohet vetëm në disa
gjendje. Me `if` ose `switch` brenda `PhaseService`, çdo metodë do të kishte kontrollin e vet të
gjendjes. Rregullat do të shpërndaheshin nëpër 5 metoda (`startPhase`, `addProgressReport`,
`submitForApproval`, `approvePhase`, `requestCorrection`), dhe një gjendje e re do të kërkonte
ndryshime në secilën.

**Zgjidhja: State.** Çdo gjendje është klasë më vete dhe di vetëm kalimet që lejohen prej saj.

| Roli në modelin State | Klasa në NdërtoKS |
|---|---|
| Konteksti | `Phase` |
| Gjendja (abstrakte) | `PhaseState` |
| Gjendjet konkrete | `NotStartedState`, `InProgressState`, `AwaitingApprovalState`, `CorrectionRequestedState`, `ApprovedState` |
| Klienti | `PhaseService` |

**Ku në kod:** një skedar për secilën klasë në `backend/src/business/phases/`, plus `PhaseStatus.ts`
dhe `InvalidTransitionError.ts`.

**Si funksionon:**
- `Phase` nuk vendos vetë: çdo kalim ia jep objektit të gjendjes dhe ruan gjendjen e re që ai kthen.
- `PhaseState` i ka të gjitha kalimet, dhe të gjitha hedhin `InvalidTransitionError`.
- Çdo gjendje konkrete mbishkruan vetëm kalimet që lejon. Tabela e plotë e kalimeve është te §1.2 (T).

```ts
export abstract class PhaseState {
  public abstract getStatus(): PhaseStatus;
  public start(): PhaseState { throw new InvalidTransitionError(this.getStatus(), "start"); }
  public submit(): PhaseState { throw new InvalidTransitionError(this.getStatus(), "submit"); }
  public approve(): PhaseState { throw new InvalidTransitionError(this.getStatus(), "approve"); }
  public requestCorrection(): PhaseState { throw new InvalidTransitionError(this.getStatus(), "requestCorrection"); }
  public canAddReport(): boolean { return false; }
}

export class InProgressState extends PhaseState {
  public getStatus(): PhaseStatus { return PhaseStatus.IN_PROGRESS; }
  public submit(): PhaseState { return new AwaitingApprovalState(); }
  public canAddReport(): boolean { return true; }
}

export class Phase {
  private state: PhaseState;
  // id, projectId, name, order, plannedStart, plannedEnd; konstruktori thërret Phase.stateFor(status)

  public submit(): void { this.state = this.state.submit(); }
  public getStatus(): PhaseStatus { return this.state.getStatus(); }

  private static stateFor(status: PhaseStatus): PhaseState {
    switch (status) {
      case PhaseStatus.NOT_STARTED: return new NotStartedState();
      case PhaseStatus.IN_PROGRESS: return new InProgressState();
      case PhaseStatus.AWAITING_APPROVAL: return new AwaitingApprovalState();
      case PhaseStatus.CORRECTION_REQUESTED: return new CorrectionRequestedState();
      case PhaseStatus.APPROVED: return new ApprovedState();
    }
  }
}
```

**Çka nuk bëjnë klasat e gjendjes.** Ato nuk e kontrollojnë rolin, detyrat e hapura ose komentin. Këto
i kontrollon `PhaseService`, sepse kërkojnë thirrje te modulet D dhe C (§2.2). Gjendja përgjigjet
vetëm për një pyetje: "a lejohet ky kalim nga këtu?"

**Alternativat që u shqyrtuan:**

| Alternativa | Pse nuk u zgjodh |
|---|---|
| `switch` sipas gjendjes në çdo metodë të `PhaseService` | Më pak skedarë, por rregullat shpërndahen nëpër 5 metoda, dhe një gjendje e re prek secilën. |
| Tabelë kalimesh (`{ from, veprimi } → to`) | E shkurtër, por nuk e mban dot sjelljen e veçantë të gjendjeve (p.sh. `canAddReport`), dhe modeli i projektimit nuk duket në kod. |

**Pse State:**
- Çdo klasë gjendjeje është e vogël dhe testohet vetëm, pa databazë. P.sh. testi me Vitest kontrollon
  që `new AwaitingApprovalState().submit()` hedh `InvalidTransitionError`.
- E mbështet vetinë "Modifikueshmëria" të SAD §4.3 dhe skenarin A-3. Për një gjendje të re shtohet
  një klasë, një vlerë në `PhaseStatus` dhe një rresht në `Phase.stateFor`. Ndryshon edhe `submit()`
  te dy klasat ekzistuese që kalojnë në gjendjen e re; lista e plotë e ndryshimeve është te §1.2 (T).
- Kostoja është 6 klasa në vend të një metode me `switch`. Për 5 gjendje kjo kosto është e vogël.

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

`TaskFactory` centralizon krijimin e dy llojeve të detyrave. `createNormalTask(...)` krijon objekt me `type = NORMAL`, `status = TODO` dhe firmën përgjegjëse (`companyMemberId`); `createCorrectionTask(event, deadline)` krijon `CORRECTION/TODO`, kopjon `phaseId` dhe komentin e pronarit nga `CorrectionRequested`, dhe merr afatin e llogaritur nga `TaskService`. Fabrika vetëm ndërton objektin: `TaskService` verifikon rregullat, e ruan përmes `TaskRepository` dhe publikon eventet përkatëse. Kështu logjika e krijimit nuk përsëritet në endpoint dhe handler.

## 5. Arsyetimi i dizajnit të detajuar
<!-- Owner: C -->

Problemi kryesor i modulit C është ndjekja e punës konkrete në secilën fazë: kompania e ndan punën në detyra, cakton vetëm punëtorët e lidhur me firmën e saj dhe vendos afatet; punëtori raporton përfundimin me fotografi. Pronari dhe arkitekti kanë pamje leximi në të gjitha detyrat e projektit, ndërsa kompania dhe punëtori kufizohen sipas firmës dhe caktimit përkatës. Kufizimet zbatohen në backend përmes `ProjectsFacade` dhe lidhjes së anëtarësisë, ruajtja e fotove bëhet përmes shërbimit të përbashkët të dokumenteve dhe modulet komunikojnë me ngjarjet e miratuara.

U shqyrtua ruajtja e `overdue` si status, një proces periodik që e ndryshon statusin, ose llogaritja gjatë leximit. Zgjidhet llogaritja nga afati dhe statusi në çdo lexim: shmanget statusi i dyfishtë dhe nuk ka vonesë të procesit periodik. Për detyrat korrigjuese u shqyrtua thirrja e drejtpërdrejtë e modulit C nga A; zgjidhet `CorrectionRequested` në `EventBus`, që A të mos varet nga `TaskService`. `TaskFactory` ndan krijimin e detyrës normale nga ajo korrigjuese, ndërsa `TaskService` mbetet përgjegjëse për validimin dhe ruajtjen.

Fotot nuk ruhen si skedarë brenda modulit `tasks`; ato ngarkohen dhe lexohen përmes shërbimit të dokumenteve të projektit, ndërsa `Task` ruan vetëm identifikuesit e provave. C lexon `projectId` dhe statusin e fazës nga tabela `phases` vetëm përmes `TaskRepository`, pa importuar kodin ose fasadën e A-së. `PhaseApproved` ruhet si mbyllje e fazës në të dhënat e C-së, që ndalimi i krijimit dhe caktimit të detyrave të mbijetojë rinisjen e serverit. Afati i parazgjedhur i detyrës korrigjuese është shtatë ditë nga marrja e ngjarjes `CorrectionRequested`.

## 6. Fjalori
<!-- Owner: A. Albanian term · English term · meaning. -->

Termat janë të renditur sipas alfabetit shqip. Kolona e dytë jep emrin që përdoret në kod.

| Termi shqip | Termi anglisht (në kod) | Kuptimi |
|---|---|---|
| Anëtarësi | `ProjectMember`, `MembershipStatus` | Lidhja e një përdoruesi me një projekt, me rolin dhe gjendjen (`ACTIVE`, `REMOVED`). Vetëm anëtari `ACTIVE` ka qasje. Ftesa është objekt më vete me status `INVITED` ose `REVOKED`; pranimi shënohet me `acceptedAt` dhe krijon anëtarësinë. |
| Aprovim | `approvePhase`, `APPROVED` | Vendimi i pronarit që e pranon fazën e dorëzuar. Është gjendje përfundimtare. |
| Arkitekt | `ARCHITECT` | Rol në projekt. I sheh fazat, raportet dhe fotot, por nuk vendos. |
| Buxheti i fazës | `PhaseBudget` | Shuma e planifikuar për një fazë, në cent euro, me gjendjen `OPEN` ose `CLOSED`. Mbyllet kur faza aprovohet. |
| Cent euro | `amountCents` | Mënyra si ruhen paratë: numër i plotë centësh (1 € = 100), pa gabime rrumbullakimi. |
| Detyrë | `Task` | Një punë konkrete brenda fazës, me afat dhe punëtor të caktuar. Gjendjet: `TODO`, `IN_PROGRESS`, `DONE`. |
| Detyrë e vonuar | `overdue` | Detyrë që nuk është `DONE` dhe ia ka kaluar afati. Llogaritet gjatë leximit; nuk ruhet si gjendje. |
| Detyrë korrigjuese | `Task` me `type = CORRECTION` | Detyra që C e krijon vetë kur pronari kërkon korrigjim. Ruan komentin e pronarit. |
| Dokument | `Document` | Skedar i ngarkuar në projekt. Fatura dhe fotoja janë lloje dokumenti. |
| Dorëzim për aprovim | `submitForApproval` | Veprimi i kompanisë që e kalon fazën te pronari. Lejohet vetëm kur faza s'ka detyra të hapura. |
| Fasadë | `Facade`, p.sh. `PhasesFacade` | Klasa e vetme e një moduli që mund ta thërrasin të tjerët. Fsheh klasat e brendshme. |
| Faturë | `Invoice` | Dokumenti që dëshmon një shpenzim. Është opsionale. |
| Fazë | `Phase` | Një pjesë e ndërtimit, p.sh. Themelet, Muret, Çatia. Ka 5 gjendje (`PhaseStatus`). |
| Foto | `Photo`, `photoIds` | Dokument fotografie: dëshmi për një detyrë ose pjesë e një raporti progresi. |
| Ftesë | `Invitation` | Kërkesa e pronarit që një përdorues ekzistues t'i bashkohet projektit me një rol. |
| Gjendje | `State`, `status` | Situata në të cilën ndodhet një objekt (fazë, detyrë, shpenzim). Përcakton cilat veprime lejohen. |
| Kalim | transition | Ndryshimi nga një gjendje në tjetrën përmes një veprimi, p.sh. `IN_PROGRESS` → `AWAITING_APPROVAL`. |
| Kërkesë për korrigjim | `requestCorrection`, `CORRECTION_REQUESTED` | Vendimi i pronarit që faza të rregullohet, me koment të detyrueshëm. |
| Kompani | `COMPANY` | Rol në projekt: firma që ndërton. Krijon fazat dhe detyrat, raporton dhe dorëzon. |
| Kundërshtim i shpenzimit | `disputeExpense`, `DISPUTED` | Pronari nuk e pranon një shpenzim dhe jep arsyen. |
| Modul | module | Njësi funksionale e sistemit, me përgjegjësi dhe ndërfaqe të vetën. NdërtoKS ka katër. |
| Ndërfaqe | interface, p.sh. `IPhasesFacade` | Lista e metodave që një klasë premton t'i ofrojë, pa treguar si. |
| Ngjarje | event, `DomainEvent` | Njoftim se diçka ndodhi, p.sh. `PhaseApproved`. Dërgohet përmes `EventBus`. |
| Njoftim | `NotificationService` | Mesazhi që i shkon një përdoruesi kur ndodh një ngjarje që e prek. |
| Op-spec | operation specification | Përshkrimi i një operacioni me sintaksën, para-kushtin dhe pas-kushtin (§2.2). |
| Paketë | package | Një folder kodi brenda një shtrese, p.sh. `business/phases`. |
| Pamja e projektit | `ProjectOverview` | Të gjitha fazat e një projekti në një vend, me detyrat dhe kostot. |
| Para-kusht | precondition | Çka duhet të vlejë para se të thirret një operacion. |
| Pas-kusht | postcondition | Çka vlen pasi operacioni përfundon me sukses. |
| Përmbledhja e detyrave | `getPhaseTaskSummary` | Numri i detyrave të një faze: gjithsej, të kryera, të hapura, të vonuara. |
| Përmbledhja e kostos | `PhaseCostSummary` | Plani, shuma e shpenzuar, mbetja dhe treguesi i buxhetit të një faze. |
| Prag | `BudgetThresholdReached`, `BudgetAlertStrategy` | Kufiri 80% ose 100% i buxhetit. Kur kalohet, paralajmërohen pronari dhe kompania. |
| Pronar | `OWNER` | Krijuesi i projektit. Vetëm ai aprovon fazat, kërkon korrigjime dhe fton anëtarë. |
| Punëtor | `WORKER` | Rol në projekt. I sheh detyrat e veta, ua ndryshon gjendjen dhe ngarkon foto. |
| Raport progresi | `ProgressReport` | Përditësimi i kompanisë për punën në një fazë, me përshkrim dhe foto. |
| Repozitor | repository | Klasa e shtresës së të dhënave që lexon dhe shkruan një tabelë me SQL. |
| Rol | `ProjectRole` | Çka mund të bëjë një anëtar në një projekt: `OWNER`, `COMPANY`, `ARCHITECT` ose `WORKER`. |
| Shërbim | service, p.sh. `PhaseService` | Klasa që zbaton rregullat e biznesit të një moduli. |
| Shpenzim | `Expense` | Një kosto e regjistruar për një fazë. Gjendjet: `RECORDED`, `CONFIRMED`, `DISPUTED`. |
| Shqyrtim i fazës | `PhaseReview` | Vendimi i ruajtur i pronarit për një fazë: aprovim ose kërkesë për korrigjim, me koment, autor dhe kohë. Nuk ndryshohet. |
| Shtresë | layer | Niveli i kodit: prezantimi, logjika e biznesit, të dhënat. Çdo shtresë thërret vetëm atë poshtë saj. |
| Token JWT | JWT token | Vargu që merr përdoruesi pas hyrjes. E dërgon me çdo kërkesë që serveri ta njohë. |
| Transaksion | transaction | Disa ndryshime në databazë që ruhen të gjitha bashkë, ose asnjëri. |
| Thirrësi | `actorId` | Përdoruesi i kyçur që e kërkon operacionin. Merret nga tokeni JWT. |

