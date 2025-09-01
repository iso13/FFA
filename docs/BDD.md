# BDD: Principles and Practices

**Behavior-Driven Development (BDD)** is a **collaborative, example-driven approach** that aligns the entire product team—Product Management (PM), Business Analysis (BA), Development (DEV), and Quality Assurance (QA)—around customer value.

BDD fosters a **shared understanding** of requirements by using natural-language Scenarios that are clear, testable, and serve as living documentation. This ensures that what we build is directly tied to business goals and customer needs.

---

## Table of Contents
- [Core Principles of BDD](#core-principles-of-bdd)
- [Practices in BDD](#practices-in-bdd)
- [Example in Gherkin](#example-in-gherkin)
- [BDD Do’s and Don’ts](#bdd-dos-and-donts)

---

## Core Principles of BDD

- **Collaboration First**
  All roles (PM, BA, DEV, QA) actively participate in defining Features and Scenarios, eliminating silos and miscommunication.

- **Shared Understanding Through Examples**
  Requirements are expressed as concrete examples in Gherkin, bridging the gap between business and technology.

- **Living Documentation**
  Scenarios double as both **documentation** and **automated acceptance tests**, always reflecting the latest system behavior.

- **Customer Value Alignment**
  Features and Scenarios are written in terms of business outcomes, not just technical tasks, ensuring work delivers real value.

---

## Practices in BDD

BDD organizes requirements into three key levels:

- **Features**
   - Represent high-level capabilities that deliver value.
  - Serve as the “why” behind system functionality.
  - **Naming Convention:** Use the format **{Verb} {Noun}** (e.g., *Process Invoice*, *Authenticate User*, *Update Profile*).
  - Avoid vague titles (❌ *User Management*) or overly technical ones (❌ *Database Sync*).  

- **Scenarios**
  - Provide specific, concrete examples of expected system behavior.
  - Cover both **happy paths** and **edge/negative cases**.

- **Steps**
  - Define preconditions, actions, and outcomes in a structured way using **Given / When / Then**.
  - Make Scenarios executable and verifiable as automated tests.

---

## Example in Gherkin

```gherkin
@domainBilling @domainClaims @priorityHigh
Feature: Process Invoice Auto-Claim
  As a billing specialist at FMNE.com
  I want eligible invoice line items to auto-generate claims
  So that reimbursable charges are processed quickly and consistently

  Background:
    Given the billing specialist is authenticated
    And the organization has auto-claim rules configured
    And the invoice "INV-1001" exists in a "Pending" state

  Scenario: Create claim for fully eligible invoice
    When the invoice "INV-1001" is processed for auto-claim
    Then a claim is created for all eligible line items
    And the invoice status becomes "Claimed"
    And the policyholder and internal stakeholders are notified
    And an audit record is captured for the auto-claim event

  Scenario: Prevent duplicate claim on reprocessing
    Given the invoice "INV-1001" has an existing claim reference
    When the invoice "INV-1001" is processed for auto-claim
    Then no new claim is created
    And the invoice status remains "Claimed"
    And an audit record indicates "no-op due to existing claim"

  Scenario Outline: Reject invoice when required data is missing
    Given the invoice "INV-1001" is missing <missingField>
    When the invoice "INV-1001" is processed for auto-claim
    Then the processing is rejected due to incomplete information
    And guidance is presented to provide all mandatory fields
    And the invoice status remains "Pending"

    Examples:
      | missingField      |
      | policy number     |
      | billing provider  |
      | service date      |
      | line item codes   |
```
---
## BDD Do’s and Don’ts

### ✅ Do’s
- Write Scenarios in business terms – focus on behavior and outcomes, not UI clicks.
- Use shared domain language – consistent terms across PM, BA, DEV, QA.
- Keep Scenarios short and focused – 5–7 Steps max.
- Cover both happy paths and edge cases – balance positive and negative outcomes.
- Make Scenarios independent – each should be executable without relying on another.
- Automate Scenarios early – so they serve as both documentation and tests.
- Refine collaboratively – hold “Three Amigos” (PM/BA, DEV, QA) sessions to align before implementation.

### ❌ Don’ts
- Don’t script click-by-click actions – avoid writing Steps like “I click the button” or “I enter text in the field.”
- Don’t duplicate Scenarios – combine similar paths using Scenario Outlines with Examples.
- Don’t use technical jargon – Scenarios should be understandable by non-technical stakeholders.
- Don’t overload with data tables – use Examples sparingly; keep readability high.
- Don’t mix multiple behaviors in one Scenario – stick to one Given / When / Then flow per behavior.
- Don’t treat BDD as just a testing tool – it’s a collaboration and communication practice, not just automation.
