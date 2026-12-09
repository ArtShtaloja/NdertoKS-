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

### 1.2 Palët e interesuara

### 1.3 Tregu i synuar

## 2. Stili arkitekturor
<!-- Owner: A -->

### 2.1 Stili i zgjedhur dhe pse i shërben produktit

NdërtoKS përdor një **kombinim të dy stileve**: **shtresor** (*layered*) dhe **të drejtuar nga
ngjarjet** (*event-driven*).

**1. Stili shtresor (i rreptë).** Ky është struktura kryesore e sistemit. Sistemi ndahet në tri
shtresa, dhe secila shtresë thërret vetëm shtresën direkt poshtë saj.

| Shtresa | Çka përmban | Çka mund të thërrasë |
|---|---|---|
| **Prezantimi** | Në klient: faqet dhe komponentët React. Në server: rrugët (*routes*), kontrollerët dhe validimi i kërkesave. | Logjikën e biznesit |
| **Logjika e biznesit** | Fasadat, shërbimet, klasat e gjendjeve, strategjitë, fabrikat, trajtuesit e ngjarjeve dhe `EventBus` | Të dhënat; fasadat e moduleve të tjera |
| **Të dhënat** | Repozitorët (SQL përmes `mysql2`) dhe ruajtja e skedarëve (`FileStorage`) | Bazën e të dhënave MySQL dhe diskun |

Prezantimi ka dy pjesë, faqet React në shfletues dhe kontrollerët në server, por është një shtresë e
vetme: asnjëra pjesë nuk përmban rregulla biznesi.

**2. Stili i drejtuar nga ngjarjet.** Brenda shtresës së biznesit, modulet njoftojnë njëri-tjetrin me
ngjarje. Një modul publikon një ngjarje (p.sh. `PhaseApproved`) në `EventBus`, dhe modulet e abonuara
në të reagojnë vetë, pa e ditur moduli publikues se kush i dëgjon.

Modulet komunikojnë vetëm në dy mënyra, të dyja brenda shtresës së biznesit:
- **drejtpërdrejt**, vetëm përmes **fasadës** së modulit tjetër (`ProjectsFacade`, `PhasesFacade`,
  `BudgetFacade`, `TasksFacade`);
- **tërthorazi**, përmes **ngjarjeve** në `EventBus`.

Asnjë modul nuk i thërret drejtpërdrejt shërbimet ose repozitorët e një moduli tjetër.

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
| *E përbashkët* | `presentation/shared`: autentifikimi, dokumentet, njoftimet | `business/shared`: `EventBus`, `NotificationService`, `AuthService` | `data/shared`: lidhja me databazën, `UserRepository`, `FileStorage` |

**Në ngjarje:**

| Moduli | Publikon | Abonohet në |
|---|---|---|
| **D · Projekti** | `ProjectInvitationCreated`, `ProjectMemberAdded` | — |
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
<!-- Owner: C. "Submit phase → request correction". Show all 4 modules, including project access checks. -->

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
| **D · Projekti & Anëtarësia** (`projects`) | Kush merr pjesë në këtë ndërtim dhe çka mund të bëjë? | Krijon projektin e ndërtimit. Fton anëtarët dhe u cakton rolin (OWNER, COMPANY, ARCHITECT, WORKER). Ndjek anëtarësinë: e ftuar, aktive, e tërhequr, e larguar. U jep moduleve të tjera kontrollin e qasjes. | `Project`, anëtarësia User–Project |
| **A · Fazat & Aprovimi** (`phases`) | Sa ka përparuar puna, dhe a e pranoj? | E ndan ndërtimin në faza (p.sh. Themelet, Muret, Çatia). Regjistron raportet e progresit me foto. Drejton aprovimin: kompania e dorëzon fazën, pronari e aprovon ose kërkon korrigjim. Ruan çdo vendim me komentin, autorin dhe datën. I jep pronarit pamjen e përgjithshme të projektit. | `Phase`, `ProgressReport`, `PhaseReview` |
| **B · Buxheti & Shpenzimet** (`budget`) | Ku shkuan paratë? | Mban buxhetin e planifikuar për çdo fazë. Regjistron shpenzimet me fatura dhe i krahason me planin. Paralajmëron kur shpenzimet arrijnë 80% dhe 100% të buxhetit. Lejon pronarin të konfirmojë ose të kundërshtojë çdo shpenzim. Mbyll buxhetin e fazës kur ajo aprovohet. | `Expense`, `Invoice`, `Phase.plannedBudget` |
| **C · Detyrat & Afatet** (`tasks`) | Kush po bën çka, dhe deri kur? | Krijon detyra brenda fazës dhe ua cakton punëtorëve. Punëtori e ndryshon gjendjen e detyrës dhe ngarkon foto. Shënon detyrat e vonuara. Krijon detyrë korrigjuese kur pronari kërkon korrigjim. U jep Fazave përmbledhjen e detyrave. | `Task`, `Photo` |

**Tabela 4.1-b: Pjesët e përbashkëta** (rregulla 3.5: bëhen nga i gjithë grupi, me commit-e të ndara)

| Pjesa | Përgjegjësia | Kush e ndërton |
|---|---|---|
| Skeleti i `backend/` dhe `EventBus` | Shtresat e serverit, konfigurimi; shpërndarja e ngjarjeve dhe katalogu i tyre | A |
| Databaza, ruajtja e skedarëve, njoftimet | Lidhja me MySQL dhe skriptet e migrimit; ngarkimi i fotove dhe faturave (`FileStorage`); `NotificationService` | B |
| Skeleti i `frontend/`, autentifikimi, përkthimet | Faqet bazë, hyrja në sistem (JWT); gjuhët shqip dhe anglisht | C |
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

#### S – Gjendjet e dukshme nga jashtë
#### C – Bashkëpunimet
#### R – Përgjegjësitë
#### I – Ndërfaqja

| Shërbimi | Sintaksa | Para-kusht | Pas-kusht |
|---|---|---|---|
| Krijo projekt | `createProject(name, address, municipality, plannedEndDate): Project` | Thirrësi është autentikuar | Projekti krijohet; thirrësi bëhet pronar aktiv |
| Fto anëtar | `inviteMember(projectId, email, role): Invitation` | Thirrësi është pronar; email-i i përket një përdoruesi ekzistues; roli është COMPANY, ARCHITECT ose WORKER | Ftesa merr gjendjen INVITED; publikohet `ProjectInvitationCreated` |
| Prano ftesën | `acceptInvitation(invitationId): ProjectMember` | Thirrësi përputhet me të ftuarin; ftesa është INVITED | Ftesa pranohet; anëtari bëhet ACTIVE; publikohet `ProjectMemberAdded` për pronarin |
| Tërhiq ftesën | `revokeInvitation(invitationId): void` | Thirrësi është pronari; ftesa është INVITED | Ftesa merr gjendjen REVOKED; i ftuari nuk fiton qasje |
| Largo anëtarin | `removeMember(projectId, memberId): void` | Thirrësi është pronari; anëtari është aktiv dhe nuk është pronari | Anëtarësia merr gjendjen REMOVED |
| Listo projektet | `listMyProjects(userId): Project[]` | Thirrësi është ai përdorues | Kthehen vetëm projektet ku anëtarësia është ACTIVE |
| Listo ftesat | `listMyInvitations(userId): Invitation[]` | Thirrësi është ai përdorues | Kthehen vetëm ftesat për atë përdorues |
| Listo anëtarët | `listProjectMembers(projectId): ProjectMember[]` | Thirrësi është anëtar aktiv i projektit | Kthehen anëtarët aktivë dhe rolet e tyre |
| Kontrollo qasjen | `assertProjectRole(projectId, userId, roles): void` | ID-të e projektit dhe përdoruesit janë të vlefshme | Kalon për anëtar aktiv me rol të lejuar; përndryshe refuzohet |

#### P – Vetitë
#### T – Kalimet mes gjendjeve
#### R – Marrëdhëniet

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
| 3 | Kompania e dorëzon fazën | A → C, A → `EventBus` | A pyet `TasksFacade.getPhaseTaskSummary()`. Nëse faza nuk ka detyra të hapura, faza kalon në `AWAITING_APPROVAL` dhe A publikon `PhaseSubmitted`. Njoftimet i tregojnë pronarit dhe arkitektit. |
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
| Krijo fazë | `createPhase(projectId, name, order, plannedStart, plannedEnd): Phase` | Thirrësi është kompania e projektit; emri nuk është bosh; `plannedStart` ≤ `plannedEnd` | Faza ekziston në gjendjen `NOT_STARTED` |
| Fillo fazën | `startPhase(phaseId): Phase` | Thirrësi është kompania e projektit; faza është `NOT_STARTED` | Faza është `IN_PROGRESS`. Fazat e tjera nuk preken. |
| Shto raport progresi | `addProgressReport(phaseId, description, photoIds): ProgressReport` | Thirrësi është kompania e projektit; faza është `IN_PROGRESS` ose `CORRECTION_REQUESTED`; përshkrimi nuk është bosh; fotot janë ngarkuar në këtë projekt | Raporti ruhet me datën e sotme dhe fotot |
| Dorëzo për aprovim | `submitForApproval(phaseId): Phase` | Thirrësi është kompania e projektit; faza është `IN_PROGRESS` ose `CORRECTION_REQUESTED`; `TasksFacade.getPhaseTaskSummary(phaseId)` kthen 0 detyra të hapura | Faza është `AWAITING_APPROVAL`; publikohet `PhaseSubmitted` |
| Aprovo fazën | `approvePhase(phaseId, comment?): PhaseReview` | Thirrësi është pronari i projektit; faza është `AWAITING_APPROVAL` | Faza është `APPROVED`; vendimi ruhet me komentin, pronarin dhe kohën; publikohet `PhaseApproved` |
| Kërko korrigjim | `requestCorrection(phaseId, comment): PhaseReview` | Thirrësi është pronari i projektit; faza është `AWAITING_APPROVAL`; komenti nuk është bosh | Faza është `CORRECTION_REQUESTED`; vendimi ruhet; publikohet `CorrectionRequested` me komentin |
| Detajet e fazës | `getPhaseDetail(phaseId): PhaseDetail` | Thirrësi është anëtar aktiv i projektit | Kthehen faza, raportet me foto, vendimet dhe përmbledhja e detyrave. Kostot kthehen vetëm për pronarin dhe kompaninë. Asgjë nuk ndryshon. |
| Pamja e projektit | `getProjectOverview(projectId): ProjectOverview` | Thirrësi është anëtar aktiv i projektit | Kthehen të gjitha fazat me gjendjen dhe përmbledhjen e detyrave. Kostot kthehen vetëm për pronarin dhe kompaninë. Asgjë nuk ndryshon. |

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

#### S – Gjendjet e dukshme nga jashtë
#### C – Bashkëpunimet
#### R – Përgjegjësitë
#### I – Ndërfaqja

| Shërbimi | Sintaksa | Para-kusht | Pas-kusht |
|---|---|---|---|
| | | | |

#### P – Vetitë
#### T – Kalimet mes gjendjeve
#### R – Marrëdhëniet

### 4.5 Moduli C: Detyrat & Afatet
<!-- Owner: C -->

#### S – Gjendjet e dukshme nga jashtë
#### C – Bashkëpunimet
#### R – Përgjegjësitë
#### I – Ndërfaqja

| Shërbimi | Sintaksa | Para-kusht | Pas-kusht |
|---|---|---|---|
| | | | |

#### P – Vetitë
#### T – Kalimet mes gjendjeve
#### R – Marrëdhëniet

## 5. Atributet e cilësisë

### 5.1 Pema e dobisë (utility tree)
<!-- Owner: B assembles it. At least 2 scenarios per member, each rated (importance, difficulty) as H/M/L. -->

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

#### Skenarët e modulit C
<!-- Owner: C -->

#### Skenarët e modulit D
<!-- Owner: D -->

### 5.3 Një skenar në detaje
<!-- Owner: C -->

## 6. Hartimi ndërmjet modeleve
<!-- Owner: B. A table plus text that links the models: a "uses" table (rows use columns), and modules → runtime parts. -->

## 7. Arsyetimi
<!-- Owner: C. The problem, the constraints, the alternatives considered, and why the final design was chosen. -->
