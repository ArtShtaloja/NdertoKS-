# NdërtoKS: Modeli konceptual

<!--
Requirement 1 (Kërkesa 1), from Kerkesat_e_Projektit:
- a UML class diagram plus a text description
- 8–10 classes with attributes; every module's concepts are visible
- associations with multiplicity
- at least one aggregation (part–whole) or one inheritance (kind-of)
The model shows the concepts of the problem, not the programmed classes.
Write the text in Albanian. Keep class names as they are.
Starting draft: docs/plan/02-shared-work-and-documents.md
Each person writes the sections marked with their letter and commits them from their own account.
-->

## Diagram klase UML
<!-- Owner: A. A Mermaid classDiagram block (GitHub renders it). Optional PNG export in img/. -->

## Përshkrimi me tekst
<!-- Owner: A writes the opening paragraph: what the model shows and how it is grouped by module. -->

### Klasat e përbashkëta

#### User
<!-- Owner: C. Attributes, meaning, associations with multiplicity. -->

### Moduli D: Projekti & Anëtarësia

#### Project
<!-- Owner: D. Include membership roles/status and invitation lifecycle on the User–Project association and its multiplicity. -->

#### Document (abstrakte)
<!-- Owner: B. Include the inheritance: Photo and Invoice are kinds of Document. -->

### Moduli A: Fazat & Aprovimi

#### Phase
<!-- Owner: A. Include the composition: a Project consists of Phases. -->

#### ProgressReport
<!-- Owner: A -->

#### PhaseReview
<!-- Owner: A -->

### Moduli B: Buxheti & Shpenzimet

#### Expense
<!-- Owner: B -->

#### Invoice
<!-- Owner: B -->

### Moduli C: Detyrat & Afatet

#### Task
<!-- Owner: C -->

#### Photo
<!-- Owner: C -->
