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
<!-- Owner: C. "Submit phase → request correction". Show all 4 modules, including project access checks. -->

## 4. DeSCRIPTR

### 4.1 De: sistemi ndahet në module
<!-- Owner: A. The 4 modules, the shared parts, and a responsibilities table (like AquaLush Table B-10-2). -->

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
