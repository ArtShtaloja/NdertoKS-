# NdërtoKS: Modeli konceptual

## Diagrami i klasave UML

```mermaid
%%{init: {"theme":"base","themeVariables":{"primaryColor":"#ffffff","primaryTextColor":"#000000","primaryBorderColor":"#000000","lineColor":"#000000","secondaryColor":"#ffffff","tertiaryColor":"#ffffff"}}}%%
classDiagram
    direction LR

    class User {
        name
        email
        phone
    }

    class Project {
        name
        address
        municipality
        startDate
        plannedEndDate
    }

    class Phase {
        name
        order
        status
        plannedStart
        plannedEnd
        plannedBudget
    }

    class ProgressReport {
        date
        description
    }

    class PhaseReview {
        decision
        comment
        date
    }

    class Expense {
        amount
        category
        date
        description
        status
    }

    class Document {
        <<abstract>>
        fileName
        uploadedAt
        category
    }

    class Invoice {
        id
        fileName
        uploadedAt
        category
    }

    class Task {
        title
        description
        deadline
        status
        type
    }

    class Photo {
        id
        fileName
        uploadedAt
        category
    }

    User "1" -- "0..*" Project : owns
    User "1..*" -- "0..*" Project : membership
    Project "1" *-- "0..*" Phase : consists of
    Phase "1" -- "0..*" ProgressReport : has
    Phase "1" -- "0..*" PhaseReview : reviewed in
    User "1" -- "0..*" PhaseReview : decides
    Phase "1" -- "0..*" Expense : incurs
    Expense "0..*" -- "0..1" Invoice : references
    Phase "1" -- "0..*" Task : contains
    User "0..1" -- "0..*" Task : assigned to
    Project "1" -- "0..*" Document : stores
    ProgressReport "0..*" -- "0..*" Photo : shows
    Task "0..*" -- "0..*" Photo : uses as evidence
    Document <|-- Invoice
    Document <|-- Photo

    note for Project "ProjectMember ruan role: OWNER, COMPANY, ARCHITECT, WORKER dhe gjendje: ACTIVE ose REMOVED. Invitation ruan gjendje INVITED ose REVOKED; pranimi shënohet me acceptedAt dhe krijon ProjectMember ACTIVE. Pronari është anëtar aktiv me rolin OWNER."
    note for Photo "Identifikuesit e Photo ruhen në lidhje me ProgressReport dhe Task; i njëjti dokument mund të përdoret në më shumë se një lidhje."

    classDef monochrome fill:#ffffff,stroke:#000000,color:#000000
    class User,Project,Phase,ProgressReport,PhaseReview,Expense,Document,Invoice,Task,Photo monochrome
```

Modeli ka **10 klasa konceptuale**. Roli dhe statusi i anëtarësisë janë të dhëna të lidhjes User–Project, jo klasë shtesë. Ftesa ruhet veçmas nga anëtarësia: `Invitation.status` është `INVITED` ose `REVOKED`; pranimi vendos `acceptedAt` dhe krijon një lidhje anëtarësie `ACTIVE`.

## Përshkrimi me tekst

Modeli paraqet konceptet kryesore të NdërtoKS-it: projektin e ndërtimit, fazat dhe aprovimet, shpenzimet, detyrat, anëtarët e projektit dhe dokumentet. `Project` mund të përmbajë disa `Phase`; çdo fazë mund të ketë raporte progresi, shqyrtime, shpenzime dhe detyra. Fotot dhe faturat janë lloje të dokumenteve.

### Klasat e përbashkëta

#### User — Moduli C (Arlind Shala)

`User` paraqet një person që përdor platformën. Emri, email-i dhe telefoni e identifikojnë personin. Roli nuk ruhet si veti e përgjithshme e përdoruesit: ai caktohet për secilin projekt përmes lidhjes me `Project`.

#### Document (abstrakte) — klasë e përbashkët, përshkrimin e përgatit Moduli B (Jon Aliu)

`Document` paraqet një skedar të ruajtur në projekt. Ai ka emër skedari, datë ngarkimi dhe kategori. `Invoice` dhe `Photo` janë lloje të `Document`.

### Moduli D: Projekti & Anëtarësia

#### Project — Moduli D (Gresa Elshani)

`Project` paraqet projektin e ndërtimit të një shtëpie dhe të dhënat kryesore të vendndodhjes e afateve të planifikuara. Çdo projekt ka një pronar dhe të paktën një anëtar. Lidhja User–Project ruan rolin dhe statusin e anëtarësisë (`ACTIVE` ose `REMOVED`); ftesat kanë statusin e tyre (`INVITED` ose `REVOKED`). E njëjta `User` mund të ketë role të ndryshme në projekte të ndryshme.

### Moduli A: Fazat & Aprovimi

#### Phase — Moduli A (Art Shtaloja)

`Phase` paraqet një pjesë të ndërtimit, si themelet, muret ose çatia. Ka emër, renditje, gjendje dhe data të planifikuara. `plannedBudget` shfaqet në model si koncept i projektit, por rregullat e buxhetit i takojnë Modulit B. Një projekt i sapokrijuar mund të mos ketë ende faza.

#### ProgressReport — Moduli A (Art Shtaloja)

`ProgressReport` paraqet përditësimin e kompanisë për punën e kryer në një fazë. Përmban datën dhe përshkrimin; mund të shoqërohet me fotografi.

#### PhaseReview — Moduli A (Art Shtaloja)

`PhaseReview` paraqet vendimin e pronarit për një fazë të dorëzuar për shqyrtim. Ai ruan vendimin, komentin dhe datën. Çdo shqyrtim ka një vendimmarrës dhe i përket një faze.

### Moduli B: Buxheti & Shpenzimet

#### Expense — Moduli B (Jon Aliu)

`Expense` paraqet një shpenzim të regjistruar për një fazë. Ai ruan shumën në cent euro, kategorinë, datën, përshkrimin dhe gjendjen e shqyrtimit. Një shpenzim mund të ketë një faturë opsionale; në zbatim ajo është një dokument me kategori `INVOICE` dhe lidhet përmes `invoiceId`.

#### Invoice — Moduli B (Jon Aliu)

`Invoice` është dokument i ngarkuar me kategori `INVOICE`. Zbatimi ruan identifikuesin dhe metadatat e skedarit; nuk ka fusha të veçanta për numrin e faturës, furnizuesin ose totalin. Shpenzimi mban identifikuesin opsional të dokumentit; zbatimi nuk ndalon që i njëjti dokument faturë të përdoret në disa shpenzime.

### Moduli C: Detyrat & Afatet

#### Task — Moduli C (Arlind Shala)

`Task` paraqet një punë konkrete brenda një faze. Ajo mund t’i caktohet një punëtori dhe ka titull, përshkrim, afat, gjendje dhe lloj, si normale ose korrigjuese. Detyra e pakryer quhet e vonuar kur afati ka kaluar; vonesa llogaritet nga afati dhe gjendja. Në zbatim, lidhja me firmën përgjegjëse ruhet në rekordin e detyrës, ndërsa identifikuesit e fotove ruhen si dëshmi.

#### Photo — Moduli C (Arlind Shala)

`Photo` paraqet dokument fotografie me kategori `PHOTO`. Skedari dhe metadatat e tij ruhen nga shërbimi i dokumenteve; lidhjet me raportet e progresit dhe detyrat ruhen veçmas. I njëjti dokument mund të lidhet me disa raporte ose detyra, përfshirë me të dy llojet e lidhjes. Zbatimi nuk ruan fusha të veçanta `caption` ose `takenAt`.

**Shënim për modelin dhe zbatimin:** `Invoice` dhe `Photo` paraqiten këtu si nënlloje konceptuale të `Document`; në databazë ato nuk kanë tabela të ndara, por rreshta në `documents` me kategori përkatëse.

## Përkatësia e koncepteve

- **Moduli A:** `Phase`, `ProgressReport`, `PhaseReview`
- **Moduli B:** `Expense`, `Invoice` dhe koncepti `Phase.plannedBudget`
- **Moduli C:** `Task`, `Photo`
- **Moduli D:** `Project` dhe anëtarësia User–Project
- **Koncepte të përbashkëta:** `User` (përshkrimin e përgatit C) dhe `Document` (përshkrimin e përgatit B)
