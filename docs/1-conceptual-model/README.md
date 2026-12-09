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
        invoiceNumber
        supplier
        total
    }

    class Task {
        title
        description
        deadline
        status
        type
    }

    class Photo {
        caption
        takenAt
    }

    User "1" -- "0..*" Project : owns
    User "1..*" -- "0..*" Project : membership
    Project "1" *-- "0..*" Phase : consists of
    Phase "1" -- "0..*" ProgressReport : has
    Phase "1" -- "0..*" PhaseReview : reviewed in
    User "1" -- "0..*" PhaseReview : decides
    Phase "1" -- "0..*" Expense : incurs
    Expense "1" -- "0..1" Invoice : supported by
    Phase "1" -- "0..*" Task : contains
    User "0..1" -- "0..*" Task : assigned to
    Project "1" -- "0..*" Document : stores
    ProgressReport "0..1" -- "0..*" Photo : shows
    Task "0..1" -- "0..*" Photo : uses as evidence
    Document <|-- Invoice
    Document <|-- Photo

    note for Project "Anëtarësia ruan role: OWNER, COMPANY, ARCHITECT, WORKER dhe gjendje: INVITED, ACTIVE, REVOKED, REMOVED. Pronari është edhe anëtar aktiv me rolin OWNER."
    note for Photo "Çdo Photo lidhet me një ProgressReport ose me një Task, jo me të dyja."

    classDef monochrome fill:#ffffff,stroke:#000000,color:#000000
    class User,Project,Phase,ProgressReport,PhaseReview,Expense,Document,Invoice,Task,Photo monochrome
```

Modeli ka **10 klasa konceptuale**. Roli dhe gjendja e anëtarësisë janë të dhëna të lidhjes User–Project, jo klasë shtesë. Kështu ruhen brenda kufirit të kërkuar edhe ftesat për anëtarët e projektit.

## Përshkrimi me tekst

Modeli paraqet konceptet kryesore të NdërtoKS-it: projektin e ndërtimit, fazat dhe aprovimet, shpenzimet, detyrat, anëtarët e projektit dhe dokumentet. `Project` mund të përmbajë disa `Phase`; çdo fazë mund të ketë raporte progresi, shqyrtime, shpenzime dhe detyra. Fotot dhe faturat janë lloje të dokumenteve.

### Klasat e përbashkëta

#### User — Moduli C (Arlind Shala)

`User` paraqet një person që përdor platformën. Emri, email-i dhe telefoni e identifikojnë personin. Roli nuk ruhet si veti e përgjithshme e përdoruesit: ai caktohet për secilin projekt përmes lidhjes me `Project`.

#### Document (abstrakte) — klasë e përbashkët, përshkrimin e përgatit Moduli B (Jon Aliu)

`Document` paraqet një skedar të ruajtur në projekt. Ai ka emër skedari, datë ngarkimi dhe kategori. `Invoice` dhe `Photo` janë lloje të `Document`.

### Moduli D: Projekti & Anëtarësia

#### Project — Moduli D (Gresa Elshani)

`Project` paraqet projektin e ndërtimit të një shtëpie dhe të dhënat kryesore të vendndodhjes e afateve të planifikuara. Çdo projekt ka një pronar dhe të paktën një anëtar. Lidhja User–Project ruan rolin dhe gjendjen e ftesës/anëtarësisë; e njëjta `User` mund të ketë role të ndryshme në projekte të ndryshme.

### Moduli A: Fazat & Aprovimi

#### Phase — Moduli A (Art Shtaloja)

`Phase` paraqet një pjesë të ndërtimit, si themelet, muret ose çatia. Ka emër, renditje, gjendje dhe data të planifikuara. `plannedBudget` shfaqet në model si koncept i projektit, por rregullat e buxhetit i takojnë Modulit B. Një projekt i sapokrijuar mund të mos ketë ende faza.

#### ProgressReport — Moduli A (Art Shtaloja)

`ProgressReport` paraqet përditësimin e kompanisë për punën e kryer në një fazë. Përmban datën dhe përshkrimin; mund të shoqërohet me fotografi.

#### PhaseReview — Moduli A (Art Shtaloja)

`PhaseReview` paraqet vendimin e pronarit për një fazë të dorëzuar për shqyrtim. Ai ruan vendimin, komentin dhe datën. Çdo shqyrtim ka një vendimmarrës dhe i përket një faze.

### Moduli B: Buxheti & Shpenzimet

#### Expense — Moduli B (Jon Aliu)

`Expense` paraqet një shpenzim të regjistruar për një fazë. Ai ruan shumën, kategorinë, datën, përshkrimin dhe gjendjen e konfirmimit. Një shpenzim mund të ketë një faturë, por fatura nuk është e detyrueshme.

#### Invoice — Moduli B (Jon Aliu)

`Invoice` paraqet dokumentin që dëshmon një shpenzim. Ai përmban numrin e faturës, furnizuesin dhe totalin. Është lloj i `Document` dhe lidhet me jo më shumë se një shpenzim.

### Moduli C: Detyrat & Afatet

#### Task — Moduli C (Arlind Shala)

`Task` paraqet një punë konkrete brenda një faze. Ajo mund t’i caktohet një punëtori dhe ka titull, përshkrim, afat, gjendje dhe lloj, si normale ose korrigjuese. Detyra e pakryer quhet e vonuar kur afati ka kaluar; vonesa llogaritet nga afati dhe gjendja, ndaj nuk është klasë apo gjendje shtesë.

#### Photo — Moduli C (Arlind Shala)

`Photo` paraqet një fotografi të ngarkuar si pjesë e një raporti progresi ose si dëshmi për një detyrë. Çdo fotografi lidhet me njërën prej tyre, jo me të dyja. `Photo` është lloj i `Document`.

## Përkatësia e koncepteve

- **Moduli A:** `Phase`, `ProgressReport`, `PhaseReview`
- **Moduli B:** `Expense`, `Invoice` dhe koncepti `Phase.plannedBudget`
- **Moduli C:** `Task`, `Photo`
- **Moduli D:** `Project` dhe anëtarësia User–Project
- **Koncepte të përbashkëta:** `User` (përshkrimin e përgatit C) dhe `Document` (përshkrimin e përgatit B)
