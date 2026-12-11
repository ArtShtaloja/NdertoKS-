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

#### Diagram klase
#### DeSCRIPTR

### 1.3 Moduli B: Buxheti & Shpenzimet
<!-- Owner: B -->

#### Diagram klase
#### DeSCRIPTR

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
| Krijo detyrë | `createTask(phaseId, title, description, deadline, assigneeId?): Task` | Thirrësi është `COMPANY`; faza nuk është e aprovuar/mbyllur; nëse caktohet punëtor, ai është anëtar aktiv me rolin `WORKER` | Ruhet detyra `NORMAL/TODO`; publikohet `TaskAssigned` nëse ka `assigneeId` |
| Cakto punëtor | `assignTask(taskId, workerId): void` | Detyra ekziston; thirrësi është `COMPANY`; punëtori është anëtar aktiv i projektit me rolin `WORKER` | Ruhet caktimi i punëtorit; publikohet `TaskAssigned(taskId, workerId)` |
| Ndrysho statusin | `updateStatus(taskId, status, photoIds?): void` | Detyra ekziston; thirrësi është punëtori i caktuar ose `COMPANY`; kalimi lejohet; për `DONE` ekziston së paku një foto e ngarkuar | Ruhet statusi dhe lidhja me fotot; për `DONE` publikohet `TaskCompleted(taskId, phaseId)` |
| Listo detyrat e mia | `getMyTasks(workerId): Task[]` | `workerId` i përket përdoruesit të kyçur | Kthehen vetëm detyrat e caktuara atij punëtori, sipas afatit në rritje; `overdue` llogaritet gjatë leximit |
| Përmbledh detyrat e fazës | `getPhaseTaskSummary(phaseId): { total, done, open, overdue }` | Faza ekziston | Kthehen numri total, të përfunduara, të hapura dhe të vonuara; përdoret nga A për dorëzimin dhe pamjen e fazës |
| Listo detyrat e fazës | `getPhaseTasks(phaseId): Array<Task & { overdue: boolean }>` | Faza ekziston; thirrësi është anëtar aktiv i projektit | Kthehen detyrat e fazës me `overdue` të llogaritur nga afati dhe statusi |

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

`TasksFacade` është pika e vetme publike e modulit `tasks`. Ajo ofron gjashtë operacionet e SAD §4.5 dhe delegon te `TaskService`; nuk përmban rregulla të statusit, qasje direkte në databazë ose logjikë të ngjarjeve. `TaskController` e përdor fasadën për rrugët `/api/tasks/...`, ndërsa A e përdor drejtpërdrejt për `getPhaseTaskSummary(phaseId)`. Modulet e tjera nuk importojnë `TaskService`, `TaskFactory`, handler-at ose `TaskRepository`.

### 4.5 Observer dhe Singleton (EventBus)
<!-- Owner: A -->

### 4.6 State: cikli i jetës së fazës
<!-- Owner: A -->

### 4.7 Strategy: paralajmërimet e buxhetit
<!-- Owner: B -->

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
