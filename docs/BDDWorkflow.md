# BDD (Behavior Driven Development) Workflow (FeatureGenAI & FeatureForgeAI)

## Visual Overview

```mermaid
flowchart LR
  A["Backlog<br>—<br>Feature Generation<br>"]
  B["Ready for Review<br>—<br>Three Amigos session<br>FeatureGenAI generates<br>Team approves Feature"]
  C["In Development<br>—<br>Dev builds feature<br>QA builds step defs in FeatureForgeAI<br>in parallel to dev coding"]
  D["In Review<br>—<br>PR + Feature review<br>Code review<br>Scenario style check"]
  E["QA / Verification<br>—<br>CI automation run<br>All scenarios pass<br>Living docs updated"]
  F["Done<br>—<br>Merged & deployed"]

  A --> B --> C --> D --> E --> F

```
---

## Workflow Overview

**Columns:**
1. Backlog
2. Ready for Review
3. In Development
4. In Review
5. QA / Verification
6. Done

---

## 1. Backlog
- Feature Title & Feature Story generation
- Ready for Scenario review

---

## 2. Ready for Dev (BDD Approval Gate)
- **Three Amigos** session (PM, BA, Dev, QA) to clarify requirements.
- **FeatureGenAI** generates `.feature` file:
  - Verb–Noun Feature name
  - Declarative steps
  - Correct domain tags
- **Team approves** the Feature file.
- **QA does not start automation yet** — waits until this approval step is complete.

---

## 3. In Development
- **Developers** start implementing the functionality.
- **QA** begins building step definitions in **FeatureForgeAI** for the approved Feature:
  - API-first automation where possible
  - UI automation for high-value user journeys
- QA and Dev collaborate to ensure automation matches implemented behavior.

---

## 4. In Review
- Pull Request (PR) includes:
  - Application code
  - `.feature` file
  - Step definitions
- Reviewers check:
  - Scenarios align with business rules
  - One-When-per-scenario rule is followed
  - Tags and style guidelines are correct
  - Step definitions are maintainable and follow automation best practices

---

## 5. QA / Verification
- CI/CD runs **FeatureForgeAI** automation.
- All scenarios must pass before moving to Done.
- Non-functional scenarios (`@perf`, `@a11y`, `@security`) are also executed here.
- Any failures are addressed before moving forward.

---

## 6. Done
- Feature and automation merged into `main`.
- Living documentation automatically updated.
- Kanban card moved to Done.

---

## QA-Specific Flow
1. **Feature Approved in Ready for Dev** → QA can start automation work.
2. **Parallel Build in In Development**:
   - QA writes step definitions in FeatureForgeAI
   - Dev implements functionality
3. **Automation Verified in QA / Verification**:
   - All scenarios must pass in CI/CD
   - QA confirms outcomes match business expectations

---

## Key Rules
- **No step definitions until Feature is approved.**
- QA starts automation as soon as Feature moves into *In Development*.
- QA prioritizes API-first automation unless UI is the main interface.
- Every card in *Done* must have automation merged alongside code.
- Features must follow **Verb–Noun** naming and BDD style guidelines.

