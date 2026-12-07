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
<!-- Owner: A. Name the style (layered + event-driven), explain why it serves the product, and show where each module sits. -->

### 2.1 Stili i zgjedhur dhe pse i shërben produktit

### 2.2 Ku vendoset çdo modul

## 3. Modelet arkitekturore

### 3.1 Modeli statik: diagram paketash
<!-- Owner: A -->

### 3.2 Modeli dinamik: diagram sekuence
<!-- Owner: C. "Submit phase → request correction". It must show at least 2 modules; this one shows all 3. -->

## 4. DeSCRIPTR

### 4.1 De: sistemi ndahet në module
<!-- Owner: A. The 3 modules, the shared parts, and a responsibilities table (like AquaLush Table B-10-2). -->

### 4.2 Moduli A: Fazat & Aprovimi
<!-- Owner: A -->

#### S – Gjendjet e dukshme nga jashtë
#### C – Bashkëpunimet
#### R – Përgjegjësitë
#### I – Ndërfaqja
<!-- Services provided: one row per operation. Then a list of services required. -->

| Shërbimi | Sintaksa | Para-kusht | Pas-kusht |
|---|---|---|---|
| | | | |

#### P – Vetitë
#### T – Kalimet mes gjendjeve
#### R – Marrëdhëniet

### 4.3 Moduli B: Buxheti & Shpenzimet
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

### 4.4 Moduli C: Detyrat & Afatet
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

#### Skenarët e modulit B
<!-- Owner: B -->

#### Skenarët e modulit C
<!-- Owner: C -->

### 5.3 Një skenar në detaje
<!-- Owner: C -->

## 6. Hartimi ndërmjet modeleve
<!-- Owner: B. A table plus text that links the models: a "uses" table (rows use columns), and modules → runtime parts. -->

## 7. Arsyetimi
<!-- Owner: C. The problem, the constraints, the alternatives considered, and why the final design was chosen. -->
