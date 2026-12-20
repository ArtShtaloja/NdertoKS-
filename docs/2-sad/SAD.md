# NdërtoKS: Dokumenti i arkitekturës (SAD)

<!--
Requirement 2 (Kërkesa 2), from Kerkesat_e_Projektit. Format: the AquaLush SAD (Appendix B.10).
Write in Albanian. Keep technical terms (SAD, DeSCRIPTR, class and method names) as they are.
Each person writes the sections marked with their letter and commits them from their own account.
Starting material: docs/plan/01-modules.md (states, interfaces, events, scenarios, sequence diagram)
and docs/plan/03-architecture.md (style, package tree, patterns).
-->

## 1. Përmbledhja e produktit
<!-- Owner: B -->

### 1.1 Vizioni

NdërtoKS u mundëson pronarëve që ndërtojnë shtëpi në Kosovë, edhe kur jetojnë jashtë vendit, ta
ndjekin punën dhe shpenzimet nga një vend i vetëm. Kompania regjistron progresin, shpenzimet dhe
detyrat; pronari sheh provat dhe vendos për fazat dhe shpenzimet. Sistemi synon të japë pamje të
qartë e të besueshme të projektit, jo të zëvendësojë komunikimin ose kontratat mes palëve.

### 1.2 Palët e interesuara

| Pala | Nevoja dhe interesi në sistem |
|---|---|
| **Pronari** | Krijon projektin, ndjek fazat dhe buxhetin, shqyrton faturat dhe aprovon punën; shpesh jeton jashtë Kosovës dhe përdor telefonin. |
| **Kompania e ndërtimit** | Planifikon fazat dhe buxhetet, regjistron progresin dhe shpenzimet, ngarkon fatura dhe organizon detyrat. |
| **Arkitekti** | Ndjek fazat dhe progresin si anëtar i projektit me rol të kufizuar; në versionin e parë nuk aprovon dhe nuk ndryshon të dhënat. |
| **Punëtorët** | Shohin detyrat e caktuara dhe përditësojnë statusin e tyre me fotografi si dëshmi. |
| **Komuna** | Është palë e jashtme e lidhur me lokacionin e projektit; nuk përdor NdërtoKS në versionin e parë. |

Qasja në të dhënat e një projekti përcaktohet nga roli i përdoruesit në atë projekt. Autentifikimi
i llogarisë është pjesë e përbashkët e sistemit; rregullat e anëtarësisë dhe roleve të projektit i
menaxhon moduli D.

### 1.3 Tregu i synuar

NdërtoKS synon kryesisht diasporën e Kosovës që financon ndërtimin e shtëpisë në vendlindje dhe
pronari që nuk mund të jetë çdo ditë në kantier. Treg i synuar janë edhe kompanitë e vogla të
ndërtimit në Kosovë, të cilat kanë nevojë për mënyrë të thjeshtë për të ndarë punën në faza, për të
regjistruar shpenzimet me fatura dhe për ta mbajtur pronarin të informuar. Versioni i parë
përqendrohet te projekte individuale ndërtimi dhe te komunikimi mes këtyre palëve.

## 2. Stili arkitekturor
<!-- Owner: A -->

### 2.1 Stili i zgjedhur dhe pse i shërben produktit

NdërtoKS përdor një **kombinim të dy stileve**: **shtresor** (*layered*) dhe **të drejtuar nga
ngjarjet** (*event-driven*).

**1. Stili shtresor.** Ky është struktura kryesore e sistemit. Kontrollerët delegojnë rregullat te
shtresa e biznesit dhe shërbimet përdorin shtresën e të dhënave. Në kodin aktual ka dy përjashtime
kompozimi: disa `routes.ts` ndërtojnë adapterë të përbashkët të të dhënave për dokumentet/njoftimet,
dhe `DashboardService` përdor një read model që pyet drejtpërdrejt disa tabela të moduleve.

| Shtresa | Çka përmban | Çka mund të thërrasë |
|---|---|---|
| **Prezantimi** | Në klient: faqet dhe komponentët React. Në server: rrugët (*routes*), kontrollerët dhe validimi i kërkesave. | Logjikën e biznesit; rrugët mund të ndërtojnë adapterë të përbashkët gjatë kompozimit |
| **Logjika e biznesit** | Fasadat, shërbimet, klasat e gjendjeve, strategjitë, fabrikat, trajtuesit e ngjarjeve dhe `EventBus` | Të dhënat; fasadat e moduleve të tjera |
| **Të dhënat** | Repozitorët (SQL përmes `mysql2`) dhe `LocalFileStorage`, zbatimi i ndërfaqes së përbashkët `FileStorage` | Bazën e të dhënave MySQL dhe diskun |

Prezantimi ka dy pjesë, faqet React në shfletues dhe kontrollerët në server. Kontrollerët nuk
mbajnë rregulla biznesi; `DashboardService` është një read model i veçantë që mbledh të dhëna nga
projektet, fazat, detyrat, buxheti, dokumentet dhe njoftimet për ekranin kryesor.

**2. Stili i drejtuar nga ngjarjet.** Brenda shtresës së biznesit, modulet njoftojnë njëri-tjetrin me
ngjarje. Një modul publikon një ngjarje (p.sh. `PhaseApproved`) në `EventBus`, dhe modulet e abonuara
në të reagojnë vetë, pa e ditur moduli publikues se kush i dëgjon.

Modulet e domenit komunikojnë në dy mënyra, të dyja brenda shtresës së biznesit:
- **drejtpërdrejt**, vetëm përmes **fasadës** së modulit tjetër (`ProjectsFacade`, `PhasesFacade`,
  `BudgetFacade`, `TasksFacade`);
- **tërthorazi**, përmes **ngjarjeve** në `EventBus`.

Asnjë modul nuk i thërret drejtpërdrejt shërbimet ose repozitorët e një moduli tjetër.

**Përjashtim në implementimin aktual:** `DashboardService` përdor `TaskDashboardRepository`, i cili
lexon disa tabela të moduleve me SQL të përbashkët për të ndërtuar një pamje të vetme. Ky read model
nuk është fasadë domeni dhe nuk përdoret nga shërbimet e moduleve; kontrollon anëtarësinë aktive në
kërkimet e veta. Gjithashtu, disa skedarë `routes.ts` ndërtojnë adapterë të përbashkët nga shtresa e
të dhënave gjatë startimit.

**Pse ky stil i shërben NdërtoKS-it:**
- **Një vendim prek disa module.** Kur pronari e aprovon një fazë, buxheti i fazës mbyllet dhe në
  fazë nuk shtohen më detyra. Moduli i Fazave vetëm publikon `PhaseApproved`; Buxheti dhe Detyrat
  reagojnë vetë. Kështu Fazat nuk varen nga Buxheti dhe Detyrat për këtë hap.
- **Pronari është jashtë vendit dhe duhet ta dijë çdo ndryshim të rëndësishëm.** Njoftimet abonohen
  në ngjarje (fazë e dorëzuar, shpenzim i ri, buxhet 80%). Një njoftim i ri shtohet pa e ndryshuar
  modulin që e shkakton.
- **Rregullat janë zemra e produktit.** Kalimet e gjendjeve të fazës, kontrolli i buxhetit dhe
  detyrat korrigjuese janë në shtresën e biznesit. Ato testohen pa UI dhe pa databazë, dhe UI-ja (për
  telefonin e pronarit dhe kompjuterin e kompanisë) ndryshon pa i prekur rregullat.
- **Katër studentë punojnë paralelisht.** Çdo modul kalon nëpër të tri shtresat dhe ka një fasadë të
  qartë. Secili e ndërton modulin e vet pa pritur të tjerët; kontrata mes tyre janë fasadat dhe
  katalogu i ngjarjeve.
- **Ruajtja mund të ndryshojë.** Fotot dhe faturat ruhen tani në disk lokal pas ndërfaqes
  `FileStorage`. Kalimi në cloud ndryshon vetëm shtresën e të dhënave.

### 2.2 Ku vendoset çdo modul

Sipas rregullës 3.4 të lëndës:

| Stili | Çfarë është moduli | Çfarë është e përbashkët për grupin |
|---|---|---|
| **Shtresor** | Një funksionalitet që kalon nëpër të gjitha shtresat. Çdo student shkruan klasat e modulit të vet në çdo shtresë. | Skeleti i shtresave dhe rregulli i varësive (një shtresë thërret vetëm shtresën poshtë saj) |
| **Event-driven** | Një komponent që publikon dhe/ose abonohet në ngjarje | Katalogu i ngjarjeve dhe mekanizmi i shpërndarjes (`EventBus`) |

**Në shtresat:** çdo modul është një prerje vertikale nëpër të tri shtresat. Në klient, çdo modul ka
faqet e veta në `frontend/src/modules/<moduli>/`.

| Moduli | Prezantimi | Logjika e biznesit | Të dhënat |
|---|---|---|---|
| **D · Projekti & Anëtarësia** | `presentation/projects` | `business/projects` | `data/projects` |
| **A · Fazat & Aprovimi** | `presentation/phases` | `business/phases` | `data/phases` |
| **B · Buxheti & Shpenzimet** | `presentation/budget` | `business/budget` | `data/budget` |
| **C · Detyrat & Afatet** | `presentation/tasks` | `business/tasks` | `data/tasks` |
| *E përbashkët* | `presentation/shared`: autentifikimi, dokumentet, njoftimet | `business/shared`: `EventBus`, `NotificationService`, `AuthService`, ndërfaqja `FileStorage` | `data/shared`: lidhja me databazën, `UserRepository`, `LocalFileStorage` (zbaton `FileStorage`) |

**Në ngjarje:**

| Moduli | Publikon | Abonohet në |
|---|---|---|
| **D · Projekti** | `ProjectInvitationCreated`, `ProjectMemberAdded`, `ProjectMemberRemoved`, `ProjectWorkerCompanyChanged` | C |
| **A · Fazat** | `PhaseSubmitted`, `PhaseApproved`, `CorrectionRequested` | — |
| **B · Buxheti** | `ExpenseRecorded`, `ExpenseDisputed`, `BudgetThresholdReached` | `PhaseApproved` (mbyll buxhetin e fazës) |
| **C · Detyrat** | `TaskAssigned`, `TaskCompleted` | `PhaseApproved` (mbyll fazën për detyra të reja), `CorrectionRequested` (krijon detyrë korrigjuese) |
| *Njoftimet (e përbashkët)* | — | të gjitha ngjarjet e mësipërme |

**Në thirrjet e drejtpërdrejta (përmes fasadave):**
- **A → C:** `TasksFacade.getPhaseTaskSummary()`. Para dorëzimit, Fazat kontrollojnë që faza nuk ka
  detyra të hapura.
- **A → B:** `BudgetFacade.getPhaseCostSummary()`, për kostot në detajet e fazës.
- **A, B, C → D:** `ProjectsFacade.assertProjectRole()`, për kontrollin e qasjes dhe të rolit.
- **D** nuk thërret asnjë modul tjetër.

Varësitë shkojnë në një drejtim: A përdor B, C dhe D; B dhe C përdorin D; D nuk përdor asnjë modul.
Buxheti dhe Detyrat mësojnë për ndryshimet e fazave vetëm përmes ngjarjeve. Prandaj **nuk ka cikle**
mes moduleve.

## 3. Modelet arkitekturore

### 3.1 Modeli statik: diagram paketash
<!-- Owner: A -->

Modeli statik tregon paketat e sistemit dhe varësitë mes tyre. Paketat ndjekin skemën e rregullës 3.4:
çdo shtresë ka një paketë për secilin modul dhe një paketë `shared` për pjesët e përbashkëta. Shigjetat
me vija të ndërprera janë varësi «use»: paketa ku nis shigjeta përdor paketën ku ajo mbaron.

**Figura 3.1-a: Paketat sipas shtresave.** Ngjyra e njëjtë tregon të njëjtin modul në çdo shtresë.

```mermaid
flowchart TB
    subgraph FE["frontend · Prezantimi në klient (React)"]
        fe_projects["modules/projects"]
        fe_phases["modules/phases"]
        fe_budget["modules/budget"]
        fe_tasks["modules/tasks"]
        fe_shared["shared"]
    end
    subgraph PR["backend/presentation · Prezantimi në server"]
        pr_projects["projects"]
        pr_phases["phases"]
        pr_budget["budget"]
        pr_tasks["tasks"]
        pr_shared["shared"]
    end
    subgraph BU["backend/business · Logjika e biznesit"]
        bu_projects["projects"]
        bu_phases["phases"]
        bu_budget["budget"]
        bu_tasks["tasks"]
        bu_shared["shared"]
    end
    subgraph DA["backend/data · Të dhënat"]
        da_projects["projects"]
        da_phases["phases"]
        da_budget["budget"]
        da_tasks["tasks"]
        da_shared["shared"]
    end
    fe_projects ~~~ pr_projects ~~~ bu_projects ~~~ da_projects
    fe_phases ~~~ pr_phases ~~~ bu_phases ~~~ da_phases
    fe_budget ~~~ pr_budget ~~~ bu_budget ~~~ da_budget
    fe_tasks ~~~ pr_tasks ~~~ bu_tasks ~~~ da_tasks
    fe_shared ~~~ pr_shared ~~~ bu_shared ~~~ da_shared
    DB[("MySQL: ndertoks")]
    FS[("uploads/")]

    FE -. "HTTP /api" .-> PR
    PR -. "«use»" .-> BU
    BU -. "«use»" .-> DA
    DA -. "SQL" .-> DB
    DA -. "skedarë" .-> FS

    classDef modD fill:#ede9fe,stroke:#6d28d9,color:#000
    classDef modA fill:#dbeafe,stroke:#1d4ed8,color:#000
    classDef modB fill:#dcfce7,stroke:#15803d,color:#000
    classDef modC fill:#ffedd5,stroke:#c2410c,color:#000
    classDef shared fill:#f3f4f6,stroke:#4b5563,color:#000
    class fe_projects,pr_projects,bu_projects,da_projects modD
    class fe_phases,pr_phases,bu_phases,da_phases modA
    class fe_budget,pr_budget,bu_budget,da_budget modB
    class fe_tasks,pr_tasks,bu_tasks,da_tasks modC
    class fe_shared,pr_shared,bu_shared,da_shared shared
```

| Ngjyra | Moduli | Pronari |
|---|---|---|
| Vjollcë | `projects`: Projekti & Anëtarësia | D |
| Blu | `phases`: Fazat & Aprovimi | A |
| Gjelbër | `budget`: Buxheti & Shpenzimet | B |
| Portokalli | `tasks`: Detyrat & Afatet | C |
| Gri | `shared`: pjesët e përbashkëta | i gjithë grupi |

**Rregullat e varësive mes shtresave:**
- `frontend` komunikon me `backend` vetëm përmes thirrjeve HTTP në `/api/<moduli>`.
- Çdo paketë përdor vetëm shtresën direkt poshtë saj dhe paketën `shared` të shtresës së vet.
- `presentation/<moduli>` përdor vetëm `business/<moduli>`.
- `business/<moduli>` përdor `data/<moduli>`, `business/shared` dhe **vetëm fasadat** e moduleve të
  tjera.
- `data/<moduli>` përdor `data/shared` (lidhja me databazën) dhe është e vetmja shtresë që shkruan SQL.

**Figura 3.1-b: Varësitë mes moduleve në shtresën e biznesit.** Çdo modul hap vetëm fasadën e vet
për modulet e tjera.

```mermaid
flowchart LR
    phases["business/phases<br/>PhasesFacade"]
    budget["business/budget<br/>BudgetFacade"]
    tasks["business/tasks<br/>TasksFacade"]
    projects["business/projects<br/>ProjectsFacade"]
    bus["business/shared<br/>EventBus · NotificationService"]

    phases -. "«use» getPhaseCostSummary()" .-> budget
    phases -. "«use» getPhaseTaskSummary()" .-> tasks
    phases -. "«use» assertProjectRole()" .-> projects
    budget -. "«use» assertProjectRole()" .-> projects
    tasks -. "«use» assertProjectRole()" .-> projects
    phases -. "publikon ngjarje" .-> bus
    projects -. "publikon ngjarje" .-> bus
    budget -. "publikon dhe abonohet" .-> bus
    tasks -. "publikon dhe abonohet" .-> bus

    classDef modD fill:#ede9fe,stroke:#6d28d9,color:#000
    classDef modA fill:#dbeafe,stroke:#1d4ed8,color:#000
    classDef modB fill:#dcfce7,stroke:#15803d,color:#000
    classDef modC fill:#ffedd5,stroke:#c2410c,color:#000
    classDef shared fill:#f3f4f6,stroke:#4b5563,color:#000
    class projects modD
    class phases modA
    class budget modB
    class tasks modC
    class bus shared
```

Nga Figura 3.1-b shihet se varësitë shkojnë vetëm në një drejtim: `phases` përdor `budget`, `tasks` dhe
`projects`; `budget` dhe `tasks` përdorin vetëm `projects`; `projects` nuk përdor asnjë modul tjetër.
Kur një fazë aprovohet ose kthehet për korrigjim, `budget` dhe `tasks` e marrin vesh përmes
`EventBus`, jo duke e thirrur `phases`. Prandaj nuk ka asnjë cikël mes paketave të moduleve.

### 3.2 Modeli dinamik: diagram sekuence
<!-- Owner: C -->

Diagrami paraqet rrjedhën nga krijimi i detyrave deri te aprovimi ose kërkesa për korrigjim. Kontrolli i roleve bëhet përmes `ProjectsFacade`; modulet komunikojnë përmes facade-ve dhe `EventBus`.

```mermaid
sequenceDiagram
    actor Company as Kompania
    actor Worker as Punëtori
    actor Owner as Pronari
    participant D as ProjectsFacade (D)
    participant A as PhasesFacade (A)
    participant C as TasksFacade (C)
    participant B as BudgetFacade (B)
    participant E as EventBus
    Company->>C: createTask(phaseId, title, description, deadline, assigneeId)
    C->>D: assertProjectRole(projectId, companyId, COMPANY)
    D-->>C: qasja u verifikua
    C->>C: krijo Task NORMAL në TODO
    C-->>E: TaskAssigned (nëse ka assignee)
    C-->>Company: Task
    Worker->>C: getMyTasks(workerId)
    C->>D: assertProjectRole(projectId, workerId, WORKER)
    D-->>C: anëtarësia u verifikua
    C-->>Worker: detyrat e caktuara, sipas afatit
    Worker->>C: updateStatus(taskId, DONE, photoIds)
    C->>C: verifiko caktimin dhe të paktën një fotografi
    C-->>E: TaskCompleted
    C-->>Worker: detyra e përfunduar
    Company->>A: submitForApproval(companyId, phaseId)
    A->>D: assertProjectRole(projectId, companyId, COMPANY)
    D-->>A: qasja u verifikua
    A->>C: getPhaseTaskSummary(phaseId)
    C-->>A: {total, done, open: 0, overdue}
    A->>E: publish(PhaseSubmitted)
    Owner->>A: getPhaseDetail(ownerId, phaseId)
    A->>D: assertProjectRole(projectId, ownerId, OWNER)
    D-->>A: qasja u verifikua
    A->>B: getPhaseCostSummary(phaseId)
    B-->>A: {planned, spent, remaining, status}
    A->>C: getPhaseTaskSummary(phaseId)
    C-->>A: {total, done, open, overdue}
    A-->>Owner: fotot, raportet, detyrat dhe kostot
    Owner->>A: requestCorrection(ownerId, phaseId, comment)
    A->>D: assertProjectRole(projectId, ownerId, OWNER)
    D-->>A: qasja u verifikua
    A->>E: publish(CorrectionRequested)
    E-->>C: CorrectionRequested
    C->>C: TaskFactory.createCorrectionTask(event)
    Worker->>C: përfundon detyrën e korrigjimit me fotografi
    C-->>E: TaskCompleted
    Company->>A: submitForApproval(companyId, phaseId)
    A->>D: assertProjectRole(projectId, companyId, COMPANY)
    D-->>A: qasja u verifikua
    A->>C: getPhaseTaskSummary(phaseId)
    C-->>A: total, done, open=0, overdue
    Owner->>A: approvePhase(ownerId, phaseId, comment?)
    A->>D: assertProjectRole(projectId, ownerId, OWNER)
    D-->>A: qasja u verifikua
    A->>E: publish(PhaseApproved)
    E-->>C: PhaseApproved
    C->>C: mbyll fazën për krijime të reja
```

Diagrami paraqet rrjedhën kur handler-at përfundojnë me sukses. `EventBus` i pret handler-at,
por kap dhe regjistron dështimet pa i riprovuar; prandaj kërkesa e fazës mund të përfundojë edhe
kur detyra korrigjuese ose mbyllja e fazës për detyra nuk u ruajt.

## 4. DeSCRIPTR

### 4.1 De: sistemi ndahet në module
<!-- Owner: A -->

NdërtoKS ndahet në **katër module funksionale**, një për çdo anëtar të grupit (rregulla 3.1). Çdo
modul i përgjigjet një pyetjeje të pronarit dhe ka përgjegjësinë e vet nga fusha e ndërtimit. Pranë
tyre janë **pjesët e përbashkëta**: autentifikimi dhe infrastruktura. Sipas rregullës 3.3, këto nuk
llogariten si module.

**Figura 4.1: Ndarja e sistemit në module**

```mermaid
flowchart TB
    sys["NdërtoKS"]
    D["D · Projekti & Anëtarësia<br/>projects"]
    A["A · Fazat & Aprovimi<br/>phases"]
    B["B · Buxheti & Shpenzimet<br/>budget"]
    C["C · Detyrat & Afatet<br/>tasks"]
    S["Pjesët e përbashkëta<br/>autentifikimi · EventBus · databaza<br/>ruajtja e skedarëve · njoftimet"]

    sys --> D
    sys --> A
    sys --> B
    sys --> C
    sys -.-> S

    classDef modD fill:#ede9fe,stroke:#6d28d9,color:#000
    classDef modA fill:#dbeafe,stroke:#1d4ed8,color:#000
    classDef modB fill:#dcfce7,stroke:#15803d,color:#000
    classDef modC fill:#ffedd5,stroke:#c2410c,color:#000
    classDef shared fill:#f3f4f6,stroke:#4b5563,color:#000,stroke-dasharray:4 3
    class D modD
    class A modA
    class B modB
    class C modC
    class S shared
```

**Tabela 4.1-a: Përgjegjësitë e moduleve**

| Moduli | Pyetja e pronarit | Përgjegjësitë | Konceptet nga modeli konceptual |
|---|---|---|---|
| **D · Projekti & Anëtarësia** (`projects`) | Kush merr pjesë në këtë ndërtim dhe çka mund të bëjë? | Krijon projektin e ndërtimit. Fton anëtarët dhe u cakton rolin (OWNER, COMPANY, ARCHITECT, WORKER). Ndjek ftesat (`INVITED`/`REVOKED`) veçmas nga anëtarësitë (`ACTIVE`/`REMOVED`). U jep moduleve të tjera kontrollin e qasjes. | `Project`, anëtarësia User–Project |
| **A · Fazat & Aprovimi** (`phases`) | Sa ka përparuar puna, dhe a e pranoj? | E ndan ndërtimin në faza (p.sh. Themelet, Muret, Çatia). Regjistron raportet e progresit me foto. Drejton aprovimin: kompania e dorëzon fazën, pronari e aprovon ose kërkon korrigjim. Ruan çdo vendim me komentin, autorin dhe datën. I jep pronarit pamjen e përgjithshme të projektit. | `Phase`, `ProgressReport`, `PhaseReview` |
| **B · Buxheti & Shpenzimet** (`budget`) | Ku shkuan paratë? | Mban buxhetin e planifikuar për çdo fazë. Regjistron shpenzimet me fatura dhe i krahason me planin. Paralajmëron kur shpenzimet arrijnë 80% dhe 100% të buxhetit. Lejon pronarin të konfirmojë ose të kundërshtojë çdo shpenzim. Mbyll buxhetin e fazës kur ajo aprovohet. | `Expense`, `Invoice`, `Phase.plannedBudget` |
| **C · Detyrat & Afatet** (`tasks`) | Kush po bën çka, dhe deri kur? | Krijon detyra brenda fazës dhe ua cakton punëtorëve. Punëtori e ndryshon gjendjen e detyrës dhe ngarkon foto. Shënon detyrat e vonuara. Krijon detyrë korrigjuese kur pronari kërkon korrigjim. U jep Fazave përmbledhjen e detyrave. | `Task`, `Photo` |

**Tabela 4.1-b: Pjesët e përbashkëta** (rregulla 3.5: bëhen nga i gjithë grupi, me commit-e të ndara)

| Pjesa | Përgjegjësia | Kush e ndërton |
|---|---|---|
| Skeleti i `backend/` dhe `EventBus` | Shtresat e serverit, konfigurimi; shpërndarja e ngjarjeve dhe katalogu i tyre | A |
| Databaza, ruajtja e skedarëve, njoftimet, autentifikimi | Lidhja me MySQL dhe skriptet e migrimit; ngarkimi i fotove dhe faturave (`FileStorage`); `NotificationService`; regjistrimi dhe hyrja në sistem (JWT: `AuthService`, `AuthController`, `AuthPage`) | B |
| Skeleti i `frontend/`, përkthimet | Faqet bazë; gjuhët shqip dhe anglisht | C |
| Integrimi i roleve të projektit | Kontrolli që çdo modul e përdor `assertProjectRole` njësoj; anëtarët e projektit për demonstrim | D |

**Tabela 4.1-c: Pse secili është modul** (rregulla 3.2: çdo modul përdor ose ofron shërbim për një
modul tjetër)

| Moduli | Ofron për modulet e tjera | Përdor nga modulet e tjera |
|---|---|---|
| **D · Projekti** | `assertProjectRole()` për A, B dhe C | — |
| **A · Fazat** | Ngjarjet `PhaseApproved` dhe `CorrectionRequested` për B dhe C | `getPhaseCostSummary()` nga B; `getPhaseTaskSummary()` nga C; `assertProjectRole()` nga D |
| **B · Buxheti** | `getPhaseCostSummary()` për A | `assertProjectRole()` nga D; ngjarjen `PhaseApproved` nga A |
| **C · Detyrat** | `getPhaseTaskSummary()` për A | `assertProjectRole()` nga D; ngjarjet `PhaseApproved` dhe `CorrectionRequested` nga A |

Detajet e secilit modul (gjendjet, ndërfaqja, vetitë dhe kalimet) janë në seksionet 4.2–4.5.

### 4.2 Moduli D: Projekti & Anëtarësia
<!-- Owner: D -->

#### Rregullat e rolit dhe firmës

- Roli është i vlefshëm vetëm brenda projektit. Pronari aktiv mund të krijojë projekte; një përdorues me ftesë të hapur ose anëtarësi aktive jo-pronare nuk mund të krijojë projekt të ri. Llogaria pa anëtarësi dhe pa ftesa mund të krijojë projektin e parë.
- Pronari fton `COMPANY` dhe `ARCHITECT`. Pronari mund të ftojë edhe `WORKER` në emër të një kompanie aktive, duke zgjedhur anëtarësinë e asaj kompanie.
- `COMPANY` fton vetëm `WORKER`; punëtori lidhet me anëtarësinë e kompanisë ftuese. Pronari mund ta ndryshojë këtë lidhje.
- Ftesa lidhet me email-in e një llogarie ekzistuese. Qasja në projekt fillon vetëm pas pranimit të ftesës. Pranimi i ftesës nuk i jep përdoruesit të drejtë krijimi projekti.
- Kompania sheh dhe menaxhon vetëm punëtorët e vet në projekt. Caktimi i detyrës pranohet vetëm për punëtor aktiv të së njëjtës kompani; punëtori sheh vetëm detyrat e veta.

#### S – Gjendjet e dukshme nga jashtë

Gjendja e anëtarësisë ruhet në `ProjectMember`; gjendja e ftesës ruhet veçmas në `Invitation`. Pranimi nuk e kalon statusin e ftesës në `ACTIVE`: vendos `acceptedAt` dhe krijon anëtarësi `ACTIVE`. Pronari krijohet si anëtar aktiv me rolin `OWNER`; ky rol nuk caktohet përmes ftesës.

| Koncepti | Gjendja | Kuptimi | Qasja |
|---|---|---|---|
| `Invitation` | `INVITED` | Përdoruesi ekzistues është ftuar; `acceptedAt` është `NULL` | Nuk ka qasje derisa të pranojë |
| `ProjectMember` | `ACTIVE` | Përdoruesi është anëtar i projektit | Qasja përcaktohet nga roli në atë projekt |
| `Invitation` | `REVOKED` | Ftesa e papranuar është tërhequr, ose një ftesë tjetër e hapur u anulua pas pranimit të një ftese | Nuk jep qasje |
| `ProjectMember` | `REMOVED` | Pronari e ka larguar anëtarin aktiv | Qasja refuzohet në kërkesën e radhës |

#### C – Bashkëpunimet

| Kur | Bashkëpunimi | Rezultati |
|---|---|---|
| Përdoruesi i kyçur krijon projekt | Përdoruesi → D | Projekti krijohet dhe krijuesi regjistrohet si anëtar aktiv me rolin `OWNER`. |
| Pronari ose kompania fton përdorues ekzistues | D → `EventBus` | Pronari fton kompani/arkitekt ose punëtor për një kompani të zgjedhur; kompania fton vetëm punëtorë të vet. Ftesa ruhet si `INVITED` me kompaninë sponsorizuese kur roli është `WORKER`. |
| I ftuari e pranon ftesën | D → `EventBus` | Anëtarësia aktivizohet; publikohet `ProjectMemberAdded(projectId, ownerId, userId, role)` dhe njoftohet pronari. |
| Pronari ose kompania sponsorizuese tërheq ftesën | Përdoruesi → D | Ftesa kalon në `REVOKED`; i ftuari nuk fiton qasje. Kompania mund të tërheqë vetëm ftesën e punëtorit që ajo ka sponsorizuar. |
| Pronari largon anëtarin | Përdoruesi → D | Anëtarësia kalon në `REMOVED`; kontrolli i radhës përmes `assertProjectRole` refuzohet. |
| Pronari largon punëtorin | D → `EventBus` → C | Publikohet `ProjectMemberRemoved`; C heq punëtorin nga detyrat pa i fshirë, duke i lënë të caktuara te e njëjta kompani. |
| Pronari transferon punëtorin | D → `EventBus` → C | Publikohet `ProjectWorkerCompanyChanged`; detyrat e firmës së vjetër mbeten te ajo firmë, por lirohet punëtori i transferuar. |
| A, B ose C kryen veprim në projekt | A/B/C → `ProjectsFacade.assertProjectRole` | D lejon veprimin vetëm për anëtar aktiv me një nga rolet e kërkuara. |

#### R – Përgjegjësitë

**Të dhënat që mban moduli:**

| Koncepti | Të dhënat |
|---|---|
| `Project` | emri, adresa, komuna, data e fillimit dhe data e planifikuar e përfundimit |
| Lidhja `User–Project` (përfshirë ftesën) | përdoruesi, projekti, roli, gjendja e anëtarësisë/ftesës dhe koha e anëtarësimit |

**Sjellja:**
- Krijon projektin dhe e bën krijuesin pronar aktiv.
- Pronari fton kompani/arkitekt dhe cakton punëtorë te kompani; kompania fton vetëm punëtorë të vet. Nuk krijon llogari përdoruesi.
- Pranon ose tërheq ftesën dhe largon anëtarë vetëm sipas gjendjeve të lejuara.
- Kthen projektet, ftesat dhe anëtarët sipas para-kushteve të shërbimeve të fasadës.
- Ofron kontrollin e rolit për A, B dhe C përmes `ProjectsFacade.assertProjectRole`.
- Publikon vetëm ngjarjet e anëtarësisë të përcaktuara në kontratën e përbashkët.

#### I – Ndërfaqja

| Shërbimi | Sintaksa | Para-kusht | Pas-kusht |
|---|---|---|---|
| Krijo projekt | `createProject(actorId, name, address, municipality, plannedEndDate): Project` | `actorId` ka të drejtë krijimi: pa anëtarësi/ftesë paraprake, ose pronar aktiv në një projekt | Projekti krijohet; thirrësi bëhet pronar aktiv |
| Kontrollo krijimin | `canCreateProject(userId): boolean` | Përdoruesi ekziston | Lejohet vetëm pronari aktiv ose llogaria e re pa anëtarësi e pa ftesë |
| Fto anëtar | `inviteMember(actorId, projectId, email, role, companyMemberId?): Invitation` | Pronari fton COMPANY/ARCHITECT ose WORKER me kompani të zgjedhur; COMPANY fton vetëm WORKER të vet; email-i është llogari ekzistuese | Ftesa merr gjendjen INVITED; punëtori lidhet me kompaninë sponsorizuese |
| Cakto firmën e punëtorit | `assignWorkerToCompany(actorId, projectId, workerMemberId, companyMemberId): void` | Thirrësi është pronar; të dy anëtarësitë janë aktive dhe në të njëjtin projekt | Punëtori lidhet me kompaninë e zgjedhur |
| Prano ftesën | `acceptInvitation(actorId, invitationId): ProjectMember` | `actorId` përputhet me të ftuarin; ftesa është `INVITED` dhe e papranuar; përdoruesi nuk është anëtar aktiv; kompania sponsorizuese e punëtorit, nëse ka, është ende aktive | Në transaksion vendoset `acceptedAt` (statusi i ftesës mbetet `INVITED`), krijohet `ProjectMember: ACTIVE` dhe ftesat e tjera të hapura të atij përdoruesi në projekt kalojnë në `REVOKED`; pas commit-it publikohet `ProjectMemberAdded` për pronarin |
| Tërhiq ftesën | `revokeInvitation(actorId, invitationId): void` | Thirrësi është pronari, ose kompania që ka ftuar punëtorin; ftesa është INVITED | Ftesa merr gjendjen REVOKED; i ftuari nuk fiton qasje |
| Largo anëtarin | `removeMember(actorId, projectId, memberId): void` | Thirrësi është pronari; anëtari është aktiv dhe nuk është pronari; nëse është kompani, nuk ka punëtorë aktivë të lidhur | Anëtarësia merr gjendjen REMOVED |
| Listo projektet | `listMyProjects(userId): Project[]` | Thirrësi është ai përdorues | Kthehen vetëm projektet ku anëtarësia është ACTIVE |
| Listo ftesat | `listMyInvitations(userId): Invitation[]` | Thirrësi është ai përdorues | Kthehen vetëm ftesat e papranuara dhe të parevokuara për atë përdorues |
| Listo anëtarët | `listProjectMembers(actorId, projectId): ProjectMember[]` | Thirrësi është anëtar aktiv i projektit | OWNER/ARCHITECT shohin ekipin; COMPANY sheh veten dhe punëtorët e vet; WORKER sheh veten dhe kompaninë e vet |
| Kontrollo qasjen | `assertProjectRole(projectId, userId, roles): void` | Projekti ekziston | Përfundon vetëm nëse përdoruesi është anëtar `ACTIVE` dhe ka një nga rolet e lejuara; përndryshe kërkesa refuzohet |

**Shërbimet e kërkuara:**

| Shërbimi | Nga | Përdorimi |
|---|---|---|
| Identiteti i përdoruesit të kyçur | `AuthService` (pjesë e përbashkët) | Merr `userId` për krijimin e projektit dhe për krahasimin e përdoruesit me ftesën. D nuk menaxhon llogaritë ose autentifikimin. |
| `EventBus.publish(event)` | pjesa e përbashkët | Publikon ngjarjet e anëtarësisë sipas katalogut; D njofton C-në për largimin ose transferimin e punëtorit që caktimet të mbeten te firma përkatëse. |
| `NotificationService` | pjesa e përbashkët | Konsumon ngjarjet e projektit dhe njofton të ftuarin ose pronarin; D nuk e thërret drejtpërdrejt. |

#### P – Vetitë

| Vetia | Çka garanton moduli |
|---|---|
| **Autorizimi** | Pronari aktiv menaxhon anëtarësitë; kompania fton vetëm punëtorë. A, B dhe C kontrollojnë rolin përmes `ProjectsFacade`; detyrat kufizojnë punëtorët sipas kompanisë. |
| **Izolimi i projektit** | Roli vlen vetëm brenda projektit përkatës; i njëjti përdorues mund të ketë role të ndryshme në projekte të ndryshme. |
| **Qasja e anëtarësisë** | Vetëm `ProjectMember.status = ACTIVE` jep qasje. `Invitation` me `INVITED` ose `REVOKED`, si dhe anëtarësia `REMOVED`, nuk autorizojnë veprime në projekt. |
| **Pronari** | Krijuesi bëhet anëtar aktiv me rolin `OWNER`; ky rol nuk caktohet si rol ftese dhe pronari nuk mund të largohet përmes `removeMember`. |
| **Gjurmueshmëria** | Roli dhe gjendja ruhen në lidhjen `User–Project`; pranimi i ftesës publikon ngjarjen përkatëse. |

#### T – Kalimet mes gjendjeve

```mermaid
stateDiagram-v2
    state "Invitation" as Invitation {
        [*] --> INVITED: inviteMember
        INVITED --> INVITED: acceptInvitation / set acceptedAt
        INVITED --> REVOKED: revokeInvitation ose pranohet ftesë tjetër
    }
    state "ProjectMember" as ProjectMember {
        [*] --> ACTIVE: createProject ose acceptInvitation
        ACTIVE --> REMOVED: removeMember (OWNER; jo pronari)
    }
```

| Nga | Veprimi | Kushti | Në | Efekti |
|---|---|---|---|---|
| — | `createProject` | Përdoruesi është autentikuar | `ProjectMember: ACTIVE` (`OWNER`) | Krijohet projekti dhe krijuesi regjistrohet si pronar aktiv. |
| — | `inviteMember` | Pronari fton `COMPANY`/`ARCHITECT` ose punëtor për firmë aktive; `COMPANY` fton vetëm `WORKER` të vet; përdoruesi ekziston | `Invitation: INVITED` | Ruhet ftesa me kompaninë sponsorizuese kur është punëtor; publikohet `ProjectInvitationCreated`. |
| `Invitation: INVITED` | `acceptInvitation` | Thirrësi përputhet me të ftuarin | Ftesa mbetet `INVITED` me `acceptedAt`; krijohet `ProjectMember: ACTIVE` | Ftesat e tjera të hapura për të njëjtin projekt anulohen; publikohet `ProjectMemberAdded`. |
| `Invitation: INVITED` | `revokeInvitation` | Thirrësi është pronari ose kompania që e dërgoi ftesën e punëtorit | `Invitation: REVOKED` | Ftesa anulohet; përdoruesi nuk merr qasje. |
| `ProjectMember: ACTIVE` | `removeMember` | Thirrësi është pronari; anëtari i synuar nuk është pronari; kompania s'ka punëtorë aktivë të lidhur | `ProjectMember: REMOVED` | Anëtari humb qasjen në kontrollin e radhës. |

Kalimet që nuk janë në tabelë refuzohen. Vetëm një anëtar aktiv me rolin `OWNER` mund të ftojë role të tjera, të caktojë firmën e një punëtori dhe të largojë anëtarë. Kompania mund të tërheqë vetëm ftesat e veta të punëtorëve.

#### R – Marrëdhëniet

- **Konceptet që zotëron:** `Project` dhe lidhja `User–Project` me rolin dhe gjendjen e anëtarësisë.
- **Përdor:** identitetin e përbashkët të përdoruesit dhe `EventBus` për publikimin e ngjarjeve të anëtarësisë.
- **Përdoret nga:** modulet A, B dhe C vetëm përmes `ProjectsFacade.assertProjectRole`; shërbimi i përbashkët i njoftimeve dëgjon ngjarjet.
- **Kufiri i modelit:** `Invitation` dhe `ProjectMember` janë forma rezultati të ndërfaqes dhe të ruajtjes; nuk shtojnë klasa në modelin konceptual prej 10 klasash. Roli dhe gjendja mbeten atribute të lidhjes `User–Project`.
- **Varësitë:** D nuk thërret A, B ose C dhe nuk importon shërbimet e tyre. Modulet e tjera nuk importojnë klasat e brendshme të D-së.

### 4.3 Moduli A: Fazat & Aprovimi
<!-- Owner: A -->

Moduli i Fazave e ndan ndërtimin në faza, regjistron përparimin e punës dhe drejton aprovimin: kompania
e dorëzon një fazë të përfunduar, dhe pronari e aprovon ose kërkon korrigjim.

#### S – Gjendjet e dukshme nga jashtë

Çdo fazë është gjithmonë në njërën nga pesë gjendjet. Përdoruesit dhe modulet e tjera e shohin
gjendjen, por vetëm moduli A e ndryshon.

| Gjendja | Kuptimi | Çka mund të bëhet |
|---|---|---|
| `NOT_STARTED` | Faza është planifikuar, por puna nuk ka filluar. | Kompania e fillon fazën. |
| `IN_PROGRESS` | Puna po bëhet. | Kompania shton raporte progresi me foto. Kur faza nuk ka detyra të hapura, kompania e dorëzon për aprovim. |
| `AWAITING_APPROVAL` | Kompania e ka dorëzuar fazën; pritet vendimi i pronarit. | Pronari e aprovon ose kërkon korrigjim. Nuk shtohen raporte. |
| `CORRECTION_REQUESTED` | Pronari ka kërkuar korrigjim me koment. | Kompania e korrigjon punën, shton raporte dhe e dorëzon sërish. |
| `APPROVED` | Pronari e ka pranuar fazën. Gjendje përfundimtare. | Faza vetëm lexohet. Buxheti i saj mbyllet dhe nuk merr detyra të reja. |

Fazat janë të pavarura nga njëra-tjetra: **disa faza mund të jenë njëkohësisht në punë**. P.sh.
kompania mund t'i fillojë Muret ndërsa Themelet presin aprovimin e pronarit.

#### C – Bashkëpunimet

Kush bën çka dhe kur, në rrjedhën kryesore të një faze:

| # | Kur | Kush | Çka ndodh |
|---|---|---|---|
| 1 | Kompania krijon ose fillon një fazë | A → D | A kontrollon me `ProjectsFacade.assertProjectRole()` që thirrësi është kompania e projektit. |
| 2 | Kompania shton raport progresi | Kompania, A | Fotot ngarkohen më parë përmes shërbimit të përbashkët të ngarkimit. A e ruan raportin me fotot e tij. |
| 3 | Kompania e dorëzon fazën | A → C, A → `EventBus` | A pyet `TasksFacade.getPhaseTaskSummary()`. Nëse faza nuk ka detyra të hapura, faza kalon në `AWAITING_APPROVAL` dhe A publikon `PhaseSubmitted`. Njoftimi i shkon pronarit. |
| 4 | Pronari e hap fazën | A → B, A → C | A merr kostot nga `BudgetFacade.getPhaseCostSummary()` dhe detyrat nga C, dhe i jep pronarit në një vend fotot, raportet, kostot dhe detyrat. |
| 5 | Pronari kërkon korrigjim | A → `EventBus` → C | A ruan vendimin dhe publikon `CorrectionRequested`. C krijon vetë një detyrë korrigjuese me komentin e pronarit. Njoftimet i tregojnë kompanisë. |
| 6 | Pronari e aprovon fazën | A → `EventBus` → B, C | A ruan vendimin dhe publikon `PhaseApproved`. B e mbyll buxhetin e fazës, C e mbyll fazën për detyra të reja. Njoftimet i tregojnë kompanisë. |

#### R – Përgjegjësitë

**Të dhënat që mban moduli:**

| Koncepti | Të dhënat |
|---|---|
| `Phase` | projekti, emri, renditja, gjendja, data e planifikuar e fillimit dhe e mbarimit |
| `ProgressReport` | faza, data, përshkrimi, fotot |
| `PhaseReview` | faza, vendimi (APPROVED ose CORRECTION_REQUESTED), komenti, kush vendosi dhe kur |

**Sjellja:**
- Krijon fazat e projektit dhe e ndjek secilën nëpër gjendjet e saj.
- Lejon vetëm kalimet e përshkruara te **T**; çdo veprim tjetër refuzohet.
- Lejon dorëzimin vetëm kur faza nuk ka detyra të hapura (pyet modulin C).
- Ruan çdo vendim të pronarit si `PhaseReview`. Vendimet nuk fshihen dhe nuk ndryshohen.
- Publikon `PhaseSubmitted`, `PhaseApproved` dhe `CorrectionRequested`, që modulet e tjera të
  reagojnë.
- I jep pronarit pamjen e plotë të një faze dhe të gjithë projektit, duke mbledhur të dhëna nga B
  dhe C.

#### I – Ndërfaqja

**Shërbimet e ofruara** (`PhasesFacade`). "Thirrësi" është përdoruesi i kyçur. Çdo shërbim e
kontrollon rolin e tij me `ProjectsFacade.assertProjectRole()`.

| Shërbimi | Sintaksa | Para-kusht | Pas-kusht |
|---|---|---|---|
| Krijo fazë | `createPhase(actorId, projectId, name, order, plannedStart, plannedEnd): Phase` | Thirrësi është kompania e projektit; emri nuk është bosh; `plannedStart` ≤ `plannedEnd` | Faza ekziston në gjendjen `NOT_STARTED` |
| Fillo fazën | `startPhase(actorId, phaseId): Phase` | Thirrësi është kompania e projektit; faza është `NOT_STARTED` | Faza është `IN_PROGRESS`. Fazat e tjera nuk preken. |
| Shto raport progresi | `addProgressReport(actorId, phaseId, description, photoIds): ProgressReport` | Thirrësi është kompania e projektit; faza është `IN_PROGRESS` ose `CORRECTION_REQUESTED`; përshkrimi nuk është bosh; fotot janë ngarkuar në këtë projekt | Raporti ruhet me datën e sotme dhe fotot |
| Dorëzo për aprovim | `submitForApproval(actorId, phaseId): Phase` | Thirrësi është kompania e projektit; faza është `IN_PROGRESS` ose `CORRECTION_REQUESTED`; `TasksFacade.getPhaseTaskSummary(phaseId)` kthen 0 detyra të hapura | Faza është `AWAITING_APPROVAL`; publikohet `PhaseSubmitted` |
| Aprovo fazën | `approvePhase(actorId, phaseId, comment?): PhaseReview` | Thirrësi është pronari i projektit; faza është `AWAITING_APPROVAL` | Faza është `APPROVED`; vendimi ruhet me komentin, pronarin dhe kohën; publikohet `PhaseApproved` |
| Kërko korrigjim | `requestCorrection(actorId, phaseId, comment): PhaseReview` | Thirrësi është pronari i projektit; faza është `AWAITING_APPROVAL`; komenti nuk është bosh | Faza është `CORRECTION_REQUESTED`; vendimi ruhet; publikohet `CorrectionRequested` me komentin |
| Detajet e fazës | `getPhaseDetail(actorId, phaseId): PhaseDetail` | Thirrësi është anëtar aktiv i projektit | Kthehen faza, raportet me foto, vendimet dhe përmbledhja e detyrave. Kostot kthehen vetëm për pronarin dhe kompaninë. Asgjë nuk ndryshon. |
| Pamja e projektit | `getProjectOverview(actorId, projectId): ProjectOverview` | Thirrësi është anëtar aktiv i projektit | Kthehen të gjitha fazat me gjendjen dhe përmbledhjen e detyrave. Kostot kthehen vetëm për pronarin dhe kompaninë. Asgjë nuk ndryshon. |

**Shërbimet e kërkuara:**

| Shërbimi | Nga | Për çka përdoret |
|---|---|---|
| `ProjectsFacade.assertProjectRole(projectId, userId, roles)` | D | Kontrolli i qasjes dhe i rolit para çdo shërbimi |
| `TasksFacade.getPhaseTaskSummary(phaseId)` | C | Kontrolli "0 detyra të hapura" para dorëzimit; përmbledhja e detyrave në detaje |
| `BudgetFacade.getPhaseCostSummary(phaseId)` | B | Kostot në detajet e fazës dhe në pamjen e projektit |
| `EventBus.publish(event)` | e përbashkët | Publikimi i `PhaseSubmitted`, `PhaseApproved` dhe `CorrectionRequested` |
| Shërbimi i ngarkimit të skedarëve | e përbashkët (B) | Fotot e raporteve ngarkohen para raportit; raporti ruan vetëm lidhjen me to |

#### P – Vetitë

| Vetia | Çka garanton moduli |
|---|---|
| **Siguria** | Vetëm pronari e aprovon fazën ose kërkon korrigjim. Vetëm kompania krijon, fillon, raporton dhe dorëzon. Arkitekti dhe punëtori vetëm lexojnë. Çdo shërbim e kontrollon rolin te moduli D. |
| **Besueshmëria** | Ndryshimi i gjendjes dhe ruajtja e vendimit ndodhin së bashku, në një transaksion të databazës. Ngjarja publikohet vetëm pasi ndryshimi është ruajtur. Një fazë nuk mund të dalë kurrë jashtë kalimeve te **T**. |
| **Gjurmueshmëria** | Çdo vendim i pronarit ruhet me autorin, kohën dhe komentin, dhe nuk fshihet. Historia e korrigjimeve të një faze mund të lexohet e plotë. |
| **Performanca** | Faqja e detajeve të fazës hapet për më pak se 2 sekonda në telefon (lidhje 4G), për një fazë me deri në 30 foto. |
| **Përdorshmëria** | Pronari jashtë vendit e sheh fazën e dorëzuar dhe e aprovon nga telefoni për më pak se 2 minuta. |
| **Modifikueshmëria** | Çdo gjendje është klasë e veçantë (modeli State). Një gjendje e re, p.sh. nënshkrimi i arkitektit para pronarit, shtohet me një klasë të re pa ndryshuar të tjerat. |

#### T – Kalimet mes gjendjeve

```mermaid
stateDiagram-v2
    [*] --> NOT_STARTED: createPhase (kompania)
    NOT_STARTED --> IN_PROGRESS: startPhase (kompania)
    IN_PROGRESS --> AWAITING_APPROVAL: submitForApproval (kompania, 0 detyra të hapura)
    AWAITING_APPROVAL --> APPROVED: approvePhase (pronari)
    AWAITING_APPROVAL --> CORRECTION_REQUESTED: requestCorrection (pronari, koment)
    CORRECTION_REQUESTED --> AWAITING_APPROVAL: submitForApproval (kompania, 0 detyra të hapura)
    APPROVED --> [*]
```

| Nga | Veprimi | Kushti | Në | Efekti |
|---|---|---|---|---|
| — | `createPhase` | thirrësi është kompania | `NOT_STARTED` | — |
| `NOT_STARTED` | `startPhase` | thirrësi është kompania | `IN_PROGRESS` | — |
| `IN_PROGRESS` | `submitForApproval` | thirrësi është kompania; 0 detyra të hapura | `AWAITING_APPROVAL` | publikohet `PhaseSubmitted` |
| `AWAITING_APPROVAL` | `approvePhase` | thirrësi është pronari | `APPROVED` | ruhet vendimi; publikohet `PhaseApproved` |
| `AWAITING_APPROVAL` | `requestCorrection` | thirrësi është pronari; komenti nuk është bosh | `CORRECTION_REQUESTED` | ruhet vendimi; publikohet `CorrectionRequested` |
| `CORRECTION_REQUESTED` | `submitForApproval` | thirrësi është kompania; 0 detyra të hapura | `AWAITING_APPROVAL` | publikohet `PhaseSubmitted` |

Çdo veprim që nuk është në tabelë refuzohet, p.sh. `approvePhase` kur faza është `IN_PROGRESS`.
Kur pronari kërkon korrigjim, moduli C krijon një detyrë korrigjuese. Kompania nuk mund ta dorëzojë
fazën sërish derisa ajo detyrë të kryhet, sepse rregulli "0 detyra të hapura" vlen edhe për të.

#### R – Marrëdhëniet

- **Përdor:**
  - D (`ProjectsFacade`) për qasjen dhe rolet;
  - C (`TasksFacade`) për përmbledhjen e detyrave;
  - B (`BudgetFacade`) për kostot;
  - pjesët e përbashkëta: `EventBus` dhe shërbimin e ngarkimit.
- **Përdoret nga:**
  - shtresa e prezantimit (`PhaseController` dhe faqet `frontend/src/modules/phases`);
  - B dhe C, vetëm përmes ngjarjeve. Ato nuk e thërrasin A drejtpërdrejt.
- **Varësitë:** A varet vetëm nga ndërfaqet e fasadave të B, C dhe D (`IBudgetFacade`,
  `ITasksFacade`, `IProjectsFacade`), jo nga klasat e tyre të brendshme. Asnjë modul nuk e thërret
  A drejtpërdrejt. Prandaj ndryshimet brenda A nuk i prekin modulet e tjera, për sa kohë ngjarjet
  mbeten të njëjta.

### 4.4 Moduli B: Buxheti & Shpenzimet
<!-- Owner: B -->

Moduli i Buxhetit mban shumën e planifikuar për secilën fazë, regjistron shpenzimet dhe faturat,
dhe i jep pronarit e kompanisë pasqyrë të kostove. Pronari mund ta konfirmojë ose kundërshtojë një
shpenzim. Kur aprovohet faza, buxheti i saj mbyllet.

#### S – Gjendjet e dukshme nga jashtë

Moduli ruan gjendjen e shpenzimit dhe të buxhetit. Gjendja e shpenzimeve të mbledhura në raport me
planin paraqitet si tregues i llogaritur.

| Koncepti | Gjendja | Kuptimi dhe veprimi i lejuar |
|---|---|---|
| `Expense` | `RECORDED` | Kompania e ka regjistruar; pronari mund ta konfirmojë ose kundërshtojë. |
| `Expense` | `CONFIRMED` | Pronari e ka konfirmuar; shpenzimi mbetet në totalin e shpenzuar. |
| `Expense` | `DISPUTED` | Pronari e ka kundërshtuar me arsye; kompania mund ta korrigjojë dhe ta regjistrojë përsëri. |
| Buxheti i fazës | `OPEN` | Pranon shpenzime dhe ndryshime të planit sipas rolit. |
| Buxheti i fazës | `CLOSED` | Faza është aprovuar; nuk pranohen shpenzime të reja. Gjendja është përfundimtare. |

Treguesi i buxhetit nuk është gjendje e ciklit jetësor: llogaritet nga shuma e shpenzimeve ndaj
buxhetit të planifikuar. Ai paraqitet si `WITHIN_BUDGET` kur plani është zero ose shpenzimi është
nën 80%, `NEAR_LIMIT` nga 80% deri në 100% (përfshirë), dhe `OVER_BUDGET` mbi 100%. Ngjarjet e
pragut publikohen vetëm kur shpenzimi rritet dhe kalon pragun 80% ose 100%.

#### C – Bashkëpunimet

| Kur | Bashkëpunimi | Rezultati |
|---|---|---|
| Pronari cakton planin për fazën | B → D përmes `ProjectsFacade.assertProjectRole` | Verifikohet se thirrësi është pronari i projektit para ruajtjes së shumës. |
| Kompania regjistron shpenzim | B → D dhe B → `EventBus` | Verifikohet roli COMPANY; ruhet shpenzimi, lidhet fatura nëse është dhënë dhe publikohet `ExpenseRecorded`. Nëse kapërcehet pragu, publikohet `BudgetThresholdReached`. |
| Pronari shqyrton shpenzimin | B → D dhe B → `EventBus` | Verifikohet roli OWNER; shpenzimi kalon në `CONFIRMED` ose `DISPUTED`. Kundërshtimi kërkon arsye dhe publikon `ExpenseDisputed`. |
| Kompania korrigjon shpenzimin e kundërshtuar | B → D dhe B → `EventBus` | Verifikohet roli COMPANY; përditësohen të dhënat e shpenzimit dhe ai kthehet në `RECORDED`. Publikohet `ExpenseRecorded` dhe, nëse kalohet prag, `BudgetThresholdReached`. |
| Pronari ose kompania hap përmbledhjen e fazës | A → `BudgetFacade.getPhaseCostSummary` → B | A merr planin, totalin e shpenzuar, shumën e mbetur dhe treguesin e buxhetit; qasja në kostot e fazës lejohet vetëm për OWNER dhe COMPANY. |
| Pronari ose kompania hap pasqyrën e projektit | kërkuesi → B | Kthehen totalet sipas fazës dhe kategorisë, vetëm për OWNER ose COMPANY; ka një rresht për çdo fazë të projektit, edhe kur faza nuk ka buxhet. |
| Faza aprovohet | A → `EventBus` → B | Trajtuesi i `PhaseApproved` e mbyll buxhetin e fazës; pas mbylljes nuk regjistrohen shpenzime të reja. |

Faturat ngarkohen përmes shërbimit të përbashkët `FileStorage`; B ruan lidhjen me dokumentin dhe
nuk e menaxhon vetë ruajtjen e skedarit. Buxheti nuk e thërret drejtpërdrejt modulin e Fazave.

#### R – Përgjegjësitë

**Të dhënat që mban moduli:**

| Koncepti | Të dhënat |
|---|---|
| `PhaseBudget` | faza, shuma e planifikuar në cent euro, gjendja `OPEN` ose `CLOSED` |
| `Expense` | faza, shuma në cent euro, kategoria, data, përshkrimi, gjendja dhe identifikuesi opsional i faturës |
| `Invoice` | dokument i ngarkuar dhe i lidhur me shpenzimin; skedari menaxhohet nga pjesa e përbashkët `FileStorage` |

**Sjellja:**
- Cakton buxhetin e fazës dhe regjistron shpenzimet vetëm sipas roleve dhe gjendjes së buxhetit.
- Llogarit shumën e shpenzuar nga shpenzimet e fazës, shumën e mbetur dhe raportin ndaj planit.
- Publikon `ExpenseRecorded` dhe `BudgetThresholdReached` kur regjistrimi shkakton kalim pragu; publikon `ExpenseDisputed` kur pronari kundërshton një shpenzim.
- I kthen shpenzimet e kundërshtuara në `RECORDED` kur kompania i korrigjon.
- Lejon pronarin të konfirmojë ose kundërshtojë shpenzimin; arsyeja e kundërshtimit ruhet.
- Reagon ndaj `PhaseApproved` duke e mbyllur buxhetin përkatës.
- Shërben përmbledhjen e kostos për modulin A dhe pasqyrën e buxhetit për përdoruesit e autorizuar.

Shumat ruhen si numra të plotë në cent euro (`amountCents`), që llogaritjet të mos varen nga
saktësia e numrave me presje dhjetore. `spent` llogaritet nga shpenzimet e fazës dhe nuk ruhet si
numër i dytë që mund të dalë mospërputhje me to.

#### I – Ndërfaqja

**Shërbimet e ofruara** (`BudgetFacade`). “Thirrësi” është përdoruesi i kyçur; veprimet ndryshuese
kontrollojnë rolin përmes `ProjectsFacade.assertProjectRole()`.

| Shërbimi | Sintaksa | Para-kusht | Pas-kusht |
|---|---|---|---|
| Cakto buxhetin e fazës | `setPhaseBudget(actorId, phaseId, amountCents): PhaseBudget` | `actorId` është pronari i projektit; faza ekziston dhe nuk është aprovuar; `amountCents` është numër i plotë pozitiv deri në kufirin `INT`; nëse buxheti ekziston, është `OPEN` | Në thirrjen e parë krijohet buxheti `OPEN`; në thirrjet pasuese përditësohet shuma e planifikuar. |
| Regjistro shpenzim | `recordExpense(actorId, phaseId, amountCents, category, date, description, invoiceId?): Expense` | `actorId` është kompania; shuma është numër i plotë pozitiv deri në kufirin `INT`; kategoria është jo bosh dhe deri në 120 karaktere; data është kalendarike e vlefshme në formatin `YYYY-MM-DD`; përshkrimi nuk është bosh; buxheti është `OPEN`; fatura, nëse jepet, është dokument `INVOICE` i të njëjtit projekt | Shpenzimi ruhet në `RECORDED`; publikohet `ExpenseRecorded`; publikohet `BudgetThresholdReached` vetëm kur rritja kalon pragun 80% ose 100%. |
| Konfirmo shpenzimin | `confirmExpense(actorId, expenseId): Expense` | `actorId` është pronari; shpenzimi është `RECORDED` | Shpenzimi kalon në `CONFIRMED`. |
| Kundërshto shpenzimin | `disputeExpense(actorId, expenseId, reason): Expense` | `actorId` është pronari; shpenzimi është `RECORDED`; arsyeja nuk është bosh | Shpenzimi kalon në `DISPUTED`; arsyeja ruhet dhe publikohet `ExpenseDisputed`. |
| Korrigjo shpenzimin | `correctExpense(actorId, expenseId, amountCents, category, date, description, invoiceId?): Expense` | `actorId` është kompania; shpenzimi është `DISPUTED`; buxheti është `OPEN`; shuma është numër i plotë pozitiv deri në kufirin `INT`; kategoria është jo bosh dhe deri në 120 karaktere; data është kalendarike e vlefshme në formatin `YYYY-MM-DD`; përshkrimi nuk është bosh; fatura e re, nëse jepet, është dokument `INVOICE` i të njëjtit projekt | Përditësohen të dhënat dhe shpenzimi kthehet në `RECORDED`; fatura ekzistuese ruhet nëse nuk jepet e re; publikohet `ExpenseRecorded` dhe `BudgetThresholdReached` nëse rritja kalon pragun 80% ose 100%. |
| Listo shpenzimet | `listExpenses(actorId, projectId): Expense[]` | `actorId` është pronari ose kompania e projektit | Kthehen shpenzimet e projektit; të dhënat nuk ndryshohen. |
| Merr përmbledhjen e kostos së fazës | `getPhaseCostSummary(phaseId): PhaseCostSummary` | Përdorim i brendshëm nga A pasi A ka kontrolluar rolin; endpoint-i i B përdor `getPhaseCostSummaryForUser(actorId, phaseId)` për kontrollin e vet | Kthehet `{planned, spent, remaining, status}`; të gjitha shumat janë cent euro. Të dhënat nuk ndryshohen. |
| Merr përmbledhjen e buxhetit të projektit | `getProjectBudgetSummary(actorId, projectId): ProjectBudgetSummary` | `actorId` është pronari ose kompania e projektit | Kthehen totalet sipas fazës dhe kategorisë; fazat pa buxhet përfshihen me plan zero; të dhënat nuk ndryshohen. |

**Shërbimet e kërkuara:**

| Shërbimi | Nga | Përdorimi |
|---|---|---|
| `ProjectsFacade.assertProjectRole(projectId, userId, roles)` | D | Kontrolli i qasjes dhe i rolit para veprimeve dhe leximit të kostove. |
| `EventBus.publish(event)` / abonimi në ngjarje | e përbashkët / A | Publikimi i `ExpenseRecorded`, `ExpenseDisputed`, `BudgetThresholdReached`; marrja e `PhaseApproved` për mbylljen e buxhetit. |
| `FileStorage` / shërbimi i ngarkimit | e përbashkët (B) | Ngarkimi i faturës dhe marrja e identifikuesit të dokumentit para regjistrimit të shpenzimit. |

#### P – Vetitë

| Vetia | Çka garanton moduli |
|---|---|
| **Saktësia** | `spent` është shuma e shpenzimeve të regjistruara për fazën; shumat ruhen në cent euro. Diferenca `remaining` llogaritet si `planned - spent`. |
| **Siguria** | Vetëm kompania regjistron ose korrigjon shpenzime dhe vetëm pronari i konfirmon ose kundërshton. Kërkesat e përdoruesit kontrollojnë projektin dhe rolin përmes D; përmbledhja e brendshme për A mbështetet në kontrollin e A-së para thirrjes, ndërsa mbyllja vjen nga ngjarja `PhaseApproved`. Kostot dhe faturat nuk u shfaqen punëtorëve. |
| **Mbyllja e fazës** | Pas `PhaseApproved`, buxheti bëhet `CLOSED` dhe çdo përpjekje për shpenzim të ri refuzohet. |
| **Performanca** | Pasqyra e buxhetit për projekt me deri në 1,000 shpenzime kthehet për më pak se 2 sekonda. |
| **Modifikueshmëria** | Rregulli i paralajmërimit është pas ndërfaqes `BudgetAlertStrategy`; pragjet mund të ndryshohen me strategji tjetër pa ndryshuar logjikën e regjistrimit të shpenzimeve. |

#### T – Kalimet mes gjendjeve

```mermaid
stateDiagram-v2
    state "Gjendja e shpenzimit" as Expense {
        [*] --> RECORDED: recordExpense (kompania)
        RECORDED --> CONFIRMED: confirmExpense (pronari)
        RECORDED --> DISPUTED: disputeExpense (pronari, arsye)
        DISPUTED --> RECORDED: correctExpense (kompania)
        CONFIRMED --> [*]
    }
    state "Gjendja e buxhetit të fazës" as PhaseBudget {
        [*] --> OPEN: caktohet buxheti
        OPEN --> CLOSED: PhaseApproved
        CLOSED --> [*]
    }
```

| Koncepti | Nga | Veprimi / kushti | Në | Efekti |
|---|---|---|---|---|
| `Expense` | — | `recordExpense`; kompania, buxheti `OPEN`, shuma pozitive | `RECORDED` | Ruhet shpenzimi; llogaritet pragu i ri dhe publikohen ngjarjet përkatëse. |
| `Expense` | `RECORDED` | `confirmExpense`; pronari | `CONFIRMED` | Ruhet vendimi i pronarit. |
| `Expense` | `RECORDED` | `disputeExpense`; pronari dhe arsye jo bosh | `DISPUTED` | Ruhet vendimi dhe arsyeja. |
| `Expense` | `DISPUTED` | `correctExpense`; kompania, buxheti `OPEN`, shuma pozitive | `RECORDED` | Përditësohen të dhënat; publikohet `ExpenseRecorded`; njoftohet pronari dhe llogaritet pragu i ri i buxhetit. |
| Buxheti i fazës | — | Caktohet shuma pozitive | `OPEN` | Faza mund të marrë shpenzime. |
| Buxheti i fazës | `OPEN` | Merret `PhaseApproved` | `CLOSED` | Nuk pranohen më shpenzime të reja në fazë. |

Kalimet që nuk figurojnë në tabelë refuzohen. Buxheti `CLOSED` nuk rihapet në këtë version.
`WITHIN_BUDGET`, `NEAR_LIMIT` dhe `OVER_BUDGET` llogariten nga plani dhe shpenzimet, prandaj
ndryshimi i totalit mund ta ndryshojë treguesin pa ndryshuar gjendjen `OPEN`/`CLOSED`.

#### R – Marrëdhëniet

- **Përdor:** D (`ProjectsFacade`) për autorizim; `EventBus` për publikim dhe abonim; `FileStorage`
  të përbashkët për faturat.
- **Përdoret nga:** A, vetëm përmes `BudgetFacade.getPhaseCostSummary()`; shtresa e prezantimit
  përmes `BudgetController` dhe `ExpenseController`.
- **Ngjarjet:** merr `PhaseApproved` nga A; publikon `ExpenseRecorded`, `ExpenseDisputed` dhe
  `BudgetThresholdReached` për `EventBus` dhe njoftimet.
- **Varësitë:** moduli nuk importon shërbime ose repozitorë të A-së. Integrimi me fazat bëhet vetëm
  me `PhaseApproved`; ndërfaqja e kostos i ekspozohet A-së përmes `IBudgetFacade`.

### 4.5 Moduli C: Detyrat & Afatet
<!-- Owner: C -->

#### S – Gjendjet e dukshme nga jashtë

- Detyra ka gjendjen `TODO`, `IN_PROGRESS` ose `DONE` dhe llojin `NORMAL` ose `CORRECTION`.
- `overdue` është tregues i llogaritur: afati ka kaluar dhe detyra nuk është `DONE`.
- Përfundimi kërkon të paktën një fotografi si dëshmi.
- Pas `PhaseApproved`, faza mbyllet për krijimin dhe caktimin e detyrave të reja.
- Pronari dhe arkitekti mund t'i shohin detyrat e të gjitha fazave të projektit; zgjedhja e një faze i filtron detyrat vetëm për atë fazë.
- Kompania sheh detyrat që i përkasin firmës së saj, ndërsa punëtori sheh vetëm detyrat e caktuara atij.
- Pronari mund të hapë hollësitë e detyrës dhe fotografitë dëshmuese të ngarkuara nga punëtori.

#### C – Bashkëpunimet

- Përdor `ProjectsFacade.assertProjectRole` për verifikimin e anëtarësisë dhe rolit.
- Publikon `TaskAssigned` dhe `TaskCompleted` në `EventBus`.
- Dëgjon `CorrectionRequested` dhe krijon detyrë `CORRECTION` me komentin e pronarit.
- Dëgjon `PhaseApproved` dhe mbyll fazën për detyra të reja.
- Dëgjon largimin ose transferimin e punëtorit dhe liron caktimin, duke ruajtur firmën përgjegjëse të detyrës.
- Përdor shërbimin e përbashkët të ngarkimit të fotografive.

#### R – Përgjegjësitë

- Krijon detyra normale për fazat dhe i cakton te punëtorët.
- Jep listën e detyrave të punëtorit sipas afatit më të afërt.
- Lejon ndryshimin e progresit dhe ruan fotografitë si dëshmi.
- Llogarit `overdue` gjatë leximit dhe ofron përmbledhjen për modulin A.
- Krijon automatikisht detyrë korrigjimi kur merr `CorrectionRequested`.

#### I – Ndërfaqja

**Shërbimet e ofruara (`TasksFacade`):**

| Shërbimi | Sintaksa | Para-kusht | Pas-kusht |
|---|---|---|---|
| Krijo detyrë | `createTask(phaseId, title, description, deadline, assigneeId?): Task` | Thirrësi (i vendosur në `TaskActorContext` nga kontrolluesi) ka rolin `COMPANY`; faza nuk është e mbyllur; punëtori i caktuar është anëtar aktiv `WORKER` i kompanisë thirrëse | Krijohet detyra `TODO` me lidhjen e kompanisë; publikohet `TaskAssigned` nëse caktohet punëtori |
| Cakto punëtor | `assignTask(taskId, workerId): void` | Thirrësi është kompania që zotëron detyrën; faza nuk është e mbyllur; punëtori është anëtar aktiv `WORKER` i asaj kompanie në projekt | Detyra i caktohet; publikohet `TaskAssigned` |
| Ndrysho gjendjen | `updateStatus(taskId, status, photoIds?): void` | Thirrësi është punëtori i caktuar dhe i lidhur me firmën e detyrës, ose kompania përgjegjëse; për `DONE` kërkohet të paktën një foto në konfigurimin aktual të verifikuesit | Përditësohet gjendja dhe lidhja me provat; për `DONE` publikohet `TaskCompleted` |
| Listo detyrat e mia | `getMyTasks(workerId): Task[]` | `workerId` përputhet me thirrësin në `TaskActorContext` | Kthehen vetëm detyrat e tij, sipas afatit |
| Përmbledh detyrat e fazës | `getPhaseTaskSummary(phaseId): { total, done, open, overdue }` | Faza ekziston; kërkesat nga API verifikojnë anëtarësinë e thirrësit në `TaskActorContext`; thirrjet e brendshme nga A vijnë pas kontrollit të vet të rolit | Kthehet numri total, të përfunduara, të hapura dhe të vonuara |
| Listo detyrat e fazës | `getPhaseTasks(phaseId): Array<Task & { overdue: boolean }>` | Thirrësi i vendosur në `TaskActorContext` është anëtar i projektit | Kthehen detyrat e fazës me `overdue` të llogaritur nga afati |

**Shërbimet e kërkuara:** `ProjectsFacade.assertProjectRole`, `EventBus.publish`, dëgjuesit `CorrectionRequested` dhe `PhaseApproved`, si dhe shërbimi i përbashkët i ngarkimit të fotografive.

#### P – Vetitë

- Kompania sheh vetëm detyrat e lidhura me anëtarësinë e firmës së saj; detyrat korrigjuese pa firmë i shfaqen kompanisë së projektit që të mund t'i marrë përsipër. Punëtori sheh vetëm detyrat e caktuara atij dhe të lidhura me firmën e tij.
- OWNER dhe ARCHITECT shohin të gjitha detyrat e fazës. Pamja e pronarit për projektin bashkon listat e fazave; filtri i fazës shfaq vetëm detyrat e fazës së zgjedhur. Këto kufizime zbatohen edhe në backend.
- Detyra `DONE` ka të paktën një fotografi dëshmuese.
- Fotografitë ruhen nga shërbimi i dokumenteve i projektit; detyra mban identifikuesit dhe i paraqet si dëshmi në hollësi.
- Detyra e korrigjimit ruan komentin e pronarit.
- `overdue` llogaritet nga afati dhe gjendja gjatë leximit.
- Faza e aprovuar nuk pranon detyra ose caktime të reja.

#### T – Kalimet mes gjendjeve

- `TODO → IN_PROGRESS`: punëtori i caktuar nis punën.
- `IN_PROGRESS → DONE`: përfundimi kërkon të paktën një fotografi.
- `DONE → IN_PROGRESS`: kompania e rihap detyrën.
- Kalimi i afatit nuk ndryshon gjendjen; `overdue` bëhet `true` nëse detyra nuk është `DONE`.
- `CorrectionRequested` krijon detyrë `CORRECTION` në `TODO` me afat shtatëditor; `PhaseApproved` mbyll fazën për krijime dhe caktime të reja.

#### R – Marrëdhëniet

- Një `Project` përmban faza; një `Phase` mund të ketë shumë `Task`.
- Një `Task` i caktohet punëtorit të projektit dhe mund të ketë shumë `Photo` si dëshmi.
- Detyra lidhet me projektin përmes fazës së saj.
- `PhasesFacade` përdor përmbledhjen e `TasksFacade`; qasja verifikohet nga `ProjectsFacade`.
- `TaskFactory` krijon detyra `NORMAL` dhe `CORRECTION`.

## 5. Atributet e cilësisë

### 5.1 Pema e dobisë (utility tree)
<!-- Owner: B assembles it. At least 2 scenarios per member, each rated (importance, difficulty) as H/M/L. -->

Pema grupon skenarët e cilësisë sipas atributit. Notimi është **(rëndësia, vështirësia)**, ku H
është e lartë, M mesatare dhe L e ulët. Skenarët shpjegohen te §5.2.

```text
Dobishmëria
├── Përdorshmëria
│   ├── A-1 Pronari aprovon fazën nga telefoni për < 2 min (H, M)
│   ├── C-1 Punëtori e përfundon detyrën me foto për < 30 sek (H, M)
│   └── D-1 Pronari fton anëtar dhe cakton rol për < 1 min (M, L)
├── Siguria
│   ├── A-2 Vetëm pronari aprovon ose kërkon korrigjim (H, L)
│   ├── B-2 Faturat dhe shumat shihen vetëm nga pronari dhe kompania (H, M)
│   ├── C-2 Punëtori sheh vetëm detyrat e veta (H, L)
│   └── D-2 Anëtari i larguar humb qasjen në kërkesën e radhës (H, M)
├── Saktësia
│   └── B-1 Shuma e shpenzuar është gjithmonë shuma e shpenzimeve (H, L)
├── Performanca
│   └── B-3 Pasqyra me 1,000 shpenzime ngarkohet për < 2 sek (M, M)
├── Modifikueshmëria
│   ├── A-3 Shtohet nënshkrimi i arkitektit për 2 ditë pune (M, M)
│   └── B-4 Ndryshohet rregulli i paralajmërimit pa prekur shpenzimet (M, L)
└── Besueshmëria
    └── C-3 Treguesi i vonesës llogaritet i saktë në çdo lexim (M, L)
```

### 5.2 Skenarët
<!-- One paragraph each, with a measurable response. Each person adds their own. -->

#### Skenarët e modulit A
<!-- Owner: A -->

**A-1 · Përdorshmëria (H, M): aprovimi nga telefoni.** Pronari, që jeton jashtë vendit
(**burimi**), merr njoftimin se kompania e ka dorëzuar fazën Themelet për aprovim (**stimuli**). Ai
e hap NdërtoKS-in në telefon, me lidhje 4G (**mjedisi**). Sistemi i tregon në një ekran fotot e
fundit, raportet, kostot e fazës kundrejt buxhetit dhe gjendjen e detyrave, me butonat "Aprovo" dhe
"Kërko korrigjim" (**përgjigjja**). Pronari e merr vendimin për më pak se 2 minuta nga hapja e
njoftimit, pa pasur nevojë për kompjuter (**masa**).
*Rëndësia H:* ky është qëllimi kryesor i produktit për pronarin jashtë vendit. *Vështirësia M:* të
dhënat vijnë nga tre module dhe duhet të shfaqen shpejt në një ekran të vogël.

**A-2 · Siguria (H, L): vetëm pronari vendos.** Kompania ose një punëtor (**burimi**) provon ta
aprovojë një fazë, ose pronari provon ta aprovojë një fazë që ende është në punë (**stimuli**), gjatë
punës normale të sistemit (**mjedisi**). Sistemi e refuzon kërkesën, nuk e ndryshon gjendjen e fazës
dhe nuk publikon asnjë ngjarje (**përgjigjja**). Të gjitha kërkesat e tilla refuzohen (100%). Çdo
vendim i pranuar ruhet me autorin, kohën dhe komentin, dhe asnjë vendim nuk mund të fshihet
(**masa**).
*Rëndësia H:* aprovimi e mbyll buxhetin dhe detyrat e fazës, prandaj një aprovim i gabuar ka kosto
reale. *Vështirësia L:* kontrolli bëhet në dy vende të qarta: `ProjectsFacade.assertProjectRole()`
dhe klasat e gjendjeve.

**A-3 · Modifikueshmëria (M, M): nënshkrimi i arkitektit.** Pronarët kërkojnë që arkitekti ta
nënshkruajë fazën para se ta aprovojë pronari (**burimi** dhe **stimuli**), kur sistemi është tashmë
në përdorim (**mjedisi**). Zhvilluesi shton një gjendje të re, p.sh. `AWAITING_ARCHITECT`, si klasë
të re gjendjeje, dhe e ndryshon vetëm kalimin pas dorëzimit (**përgjigjja**). Ndryshimi kryhet për
2 ditë pune. Modulet B, C dhe D nuk ndryshohen fare (**masa**).
*Rëndësia M:* kërkesë e mundshme, por jo e nevojshme për versionin e parë. *Vështirësia M:* varet nga
një zbatim i pastër i modelit State.

#### Skenarët e modulit B
<!-- Owner: B -->

**B-1 · Saktësia (H, L): shuma e shpenzuar.** Kompania regjistron ose korrigjon një shpenzim
(**burimi**) gjatë përdorimit normal të sistemit (**mjedisi**). Moduli B ruan shumën si numër të
plotë centësh dhe e llogarit `spent` nga shpenzimet e fazës (**përgjigjja**). Pas çdo regjistrimi,
`spent` është i barabartë me shumën e vlerave `amountCents` të shpenzimeve të asaj faze; nuk ka
gabim rrumbullakimi (**masa**). *Rëndësia H:* pronari e përdor këtë vlerë për të vlerësuar koston
reale të ndërtimit. *Vështirësia L:* llogaritja përdor numra të plotë dhe një burim të vetëm të së
vërtetës.

**B-2 · Siguria (H, M): qasje e kufizuar në fatura.** Një punëtor provon të hapë përmbledhjen e
kostos ose identifikuesin e faturës së projektit (**burimi dhe stimuli**) gjatë përdorimit normal
(**mjedisi**). B kontrollon rolin e projektit përmes `ProjectsFacade` dhe refuzon kërkesën pa
kthyer shumë apo të dhëna të faturës (**përgjigjja**). 100% e kërkesave nga WORKER refuzohen; OWNER
ose COMPANY mund të lexojnë këto të dhëna (**masa**). *Rëndësia H:* faturat dhe kostot janë
informacion financiar i projektit. *Vështirësia M:* kontrolli duhet të zbatohet njësoj në të gjitha
rrugët e leximit dhe bashkërendohet me D.

**B-3 · Performanca (M, M): pasqyra e buxhetit.** Pronari hap pasqyrën e një projekti me 1,000
shpenzime (**burimi dhe stimuli**) në lidhje normale interneti (**mjedisi**). Sistemi kthen totalet
sipas fazës dhe kategorisë (**përgjigjja**) për më pak se 2 sekonda (**masa**). *Rëndësia M:*
pasqyra përdoret rregullisht, por vonesa e shkurtër nuk pengon regjistrimin e punës. *Vështirësia
M:* kërkohet agregim efikas pa humbur saktësinë e shumave.

**B-4 · Modifikueshmëria (M, L): ndryshimi i pragut të paralajmërimit.** Ekipi vendos që paralajmërimi
të dërgohet në një përqindje tjetër, p.sh. 90% (**burimi dhe stimuli**) ndërsa sistemi është në
përdorim (**mjedisi**). Zhvilluesi shton ose zëvendëson implementimin e `BudgetAlertStrategy`
(**përgjigjja**). Rregulli i ri vendoset pa ndryshuar `Expense`, `ExpenseRepository` ose logjikën e
regjistrimit dhe brenda një dite pune (**masa**). *Rëndësia M:* pragjet mund të ndryshojnë nga
feedback-u, por 80% / 100% mjaftojnë për versionin e parë. *Vështirësia L:* `Strategy` e ndan
llogaritjen e pragut nga shërbimi i shpenzimeve.

#### Skenarët e modulit C
<!-- Owner: C -->

- **Përdorshmëria (H, M):** Punëtori në kantier, me lidhje mobile, hap një detyrë, ngarkon fotografinë dhe e shënon `DONE` brenda 30 sekondave; fotografia zvogëlohet nën 1 MB para ngarkimit.
- **Siguria (H, L):** Lista e punëtorit përmban vetëm detyrat e caktuara atij në projekte ku është anëtar aktiv; kërkesa pa qasje refuzohet.
- **Besueshmëria (M, L):** Leximi i parë pas afatit e shfaq detyrën e papërfunduar `overdue`, pa proces periodik; detyrat `DONE` nuk shënohen të vonuara.

#### Skenarët e modulit D
<!-- Owner: D -->

**D-1 · Përdorshmëria (M, L): ftesa e anëtarit.** Pronari i një projekti (**burimi**) zgjedh një përdorues ekzistues, cakton rolin `COMPANY`, `ARCHITECT` ose `WORKER` dhe dërgon ftesën (**stimuli**) nga telefoni ose kompjuteri gjatë përdorimit normal (**mjedisi**). Sistemi e ruan ftesën si `INVITED` dhe konfirmon dërgimin (**përgjigjja**). Pronari e përfundon ftesën dhe caktimin e rolit për më pak se një minutë (**masa**). *Rëndësia M:* ftesat mundësojnë bashkëpunimin në projekt. *Vështirësia L:* rrjedha përdor një përdorues ekzistues dhe një rol të projektit.

**D-2 · Siguria (H, M): largimi heq qasjen.** Një anëtar i larguar (**burimi**) provon të hapë të dhënat e projektit me kërkesën e radhës (**stimuli**) pasi pronari ka kryer `removeMember`, gjatë punës normale (**mjedisi**). `ProjectsFacade.assertProjectRole` e gjen anëtarësinë `REMOVED` dhe refuzon kërkesën pa kthyer të dhëna të projektit (**përgjigjja**). Të gjitha kërkesat pas largimit refuzohen (**masa**). *Rëndësia H:* të dhënat e projektit u shfaqen vetëm anëtarëve aktivë. *Vështirësia M:* çdo modul duhet ta përdorë të njëjtën fasadë për kontrollin e qasjes.

### 5.3 Një skenar në detaje
<!-- Owner: C -->

**Pronari aprovon një fazë nga telefoni.** Stimuli është prekja e butonit “Aprovo” pasi pronari shqyrton fazën. Burimi është pronari i autentikuar; mjedisi është telefoni me lidhje interneti dhe faza është `AWAITING_APPROVAL`. Moduli A kontrollon rolin përmes `ProjectsFacade`, e kalon fazën në `APPROVED` dhe publikon `PhaseApproved`. Moduli C e pranon eventin dhe e mbyll fazën për krijime të reja detyrash; moduli B e mbyll buxhetin për fazën. Përgjigjja e sistemit është konfirmimi i aprovimit. Matja: konfirmimi shfaqet brenda 3 sekondave dhe të dy dëgjuesit i zbatojnë ndryshimet brenda 5 sekondave në kushte normale.

## 6. Hartimi ndërmjet modeleve
<!-- Owner: B. A table plus text that links the models: a "uses" table (rows use columns), and modules → runtime parts. -->

Modeli konceptual përshkruan konceptet e ndërtimit; SAD-i i cakton ato moduleve dhe përcakton
ndërveprimet. Në implementim, klasat konceptuale bëhen pjesë të paketave të biznesit dhe të të
dhënave, ndërsa rrugët HTTP dhe faqet paraqesin shërbimet e moduleve. Tabela e parë tregon cilat
module përdorin konceptet e cilave module; shenja ✓ shënon përdorim të drejtpërdrejtë. `User` dhe
`Document` janë koncepte të përbashkëta.

**Tabela 6.1: Modulet që përdorin konceptet e modelit konceptual**

| Moduli përdor ↓ / Koncepti → | `Project` (D) | `Phase`, `ProgressReport`, `PhaseReview` (A) | `Expense`, `Invoice` (B) | `Task` (C) | `User`, `Document` (shared) |
|---|---:|---:|---:|---:|---:|
| **D · Projekti & Anëtarësia** | ✓ | — | — | — | ✓ |
| **A · Fazat & Aprovimi** | ✓ | ✓ | ✓ | ✓ | ✓ |
| **B · Buxheti & Shpenzimet** | ✓ | ✓ | ✓ | — | ✓ |
| **C · Detyrat & Afatet** | ✓ | ✓ | — | ✓ | ✓ |

Moduli A përdor kostot e B-së për detajet e fazës dhe përmbledhjen e projektit. Moduli B përdor
identifikuesin e fazës për buxhetin dhe lidh faturën (`Invoice`) me dokumentin e përbashkët; ai nuk
ndryshon ciklin jetësor të Fazave. `Phase.plannedBudget` i modelit konceptual realizohet si shuma e
planifikuar që menaxhon B për fazën. Të gjitha shumat kalojnë në sistem si cent euro. Qasja në
projektet dhe përdoruesit verifikohet përmes `ProjectsFacade`, jo përmes importimit të klasave të
brendshme të D-së.

**Tabela 6.2: Modulet dhe pjesët përkatëse në kohën e ekzekutimit**

| Moduli / përgjegjësia | Prezantimi (klient dhe server) | Logjika e biznesit | Të dhënat |
|---|---|---|---|
| **D · Projekti & Anëtarësia** | `frontend/src/modules/projects/`; `presentation/projects` | `business/projects` (`ProjectsFacade`, `ProjectService`) | `data/projects` |
| **A · Fazat & Aprovimi** | `frontend/src/modules/phases/`; `presentation/phases` | `business/phases` (`PhasesFacade`, `PhaseService`) | `data/phases` |
| **B · Buxheti & Shpenzimet** | `frontend/src/modules/budget/`; `presentation/budget` (`BudgetController`, `ExpenseController`) | `business/budget` (`BudgetFacade`, `BudgetService`, `BudgetAlertStrategy`, `PhaseApprovedHandler`) | `data/budget` (`BudgetRepository`, `ExpenseRepository`) |
| **C · Detyrat & Afatet** | `frontend/src/modules/tasks/`; `presentation/tasks` | `business/tasks` (`TasksFacade`, `TaskService`, `TaskFactory`) | `data/tasks` |
| **Kalendari** *(faqe klienti, jo modul domeni)* | `frontend/src/modules/calendar/` | —; mbledh të dhëna përmes API-ve ekzistuese | Ngjarjet manuale ruhen në `localStorage` të shfletuesit; nuk ka ruajtje serveri |
| **E përbashkët** | faqet e autentifikimit dhe rrugët e dokumenteve/njoftimeve | `business/shared` (`EventBus`, `NotificationService`, `AuthService`, ndërfaqja `FileStorage`) | `data/shared` (`Database`, `UserRepository`, `LocalFileStorage`, `DocumentRepository`, `NotificationRepository`) |

Në të gjitha modulet, faqet React komunikojnë me kontrollerët Express përmes `/api/<moduli>`;
kontrollerët thërrasin fasadën e modulit, shërbimi zbaton rregullat dhe repozitorët ruajnë të
dhënat në MySQL. Pjesa e përbashkët `FileStorage` ruan skedarët e faturave, ndërsa B ruan lidhjen
mes shpenzimit dhe dokumentit. Ngjarjet kalojnë përmes `EventBus`: B merr `PhaseApproved` dhe
publikon ngjarjet e shpenzimit dhe pragut.

## 7. Arsyetimi
<!-- Owner: C -->

Problemi është koordinimi i punës në kantier: kompania i ndan fazat në detyra me përgjegjës dhe afate, ndërsa punëtori raporton progresin me fotografi. Kufizimet janë ndarja në katër module, autorizimi sipas anëtarësisë dhe roleve, komunikimi me `EventBus` dhe fakti që `tasks` nuk zotëron autentifikimin, projektet apo fazat.

U shqyrtuan tri mënyra për vonesat: ruajtja e `overdue` si gjendje, proces periodik, ose llogaritja gjatë leximit. U zgjodh llogaritja gjatë leximit për të shmangur gjendjen e dyfishtë dhe vonesën periodike. Për korrigjimet u shqyrtua thirrja e drejtpërdrejtë e shërbimit të C nga A; u zgjodh `CorrectionRequested` në `EventBus`, që ruan kufijtë e moduleve. `TaskFactory` centralizon krijimin e detyrave normale dhe të korrigjimit.

Kompromisi është se përpunimi i eventit mund të ketë vonesë; prandaj skenari cakton kufirin 5 sekonda në kushte normale. Fotografitë trajtohen nga shërbimi i përbashkët i ngarkimit, jo nga logjika e brendshme e modulit `tasks`.
<!-- Owner: C. The problem, the constraints, the alternatives considered, and why the final design was chosen. -->
