@createClaim @createFNOL @createFirstNoticeOfLoss @wip
Feature: Create First Notice of Loss
  As a Clerk or Customer Support representative
  I want to create First Notice of Loss (FNOL) for policy holders
  So that claims can be processed efficiently while ensuring coverage validation

  Background:
    Given I am logged in with FNOL creation permissions

  Scenario Outline: Create FNOL for Policy with Active Coverage
    And a valid policy is found during policy search
    And the policy has active coverage for the reported loss typ
    When I as a "<role>" create an FNOL with loss details within policy period
    Then the FNOL is successfully created
    And routes to appropriate adjuster based on loss type and complexity

    Examples:
      | role             |
      | Clerk            |
      | Customer Support |

  Scenario Outline: Create FNOL for Policy Without Coverage
    And a valid policy is found during policy search
    And the policy does not have coverage for the reported loss type
    When I as a "<role>" attempt to create an FNOL
    Then the system displays coverage denial message
    And creates a "No Coverage" record for documentation

    Examples:
      | role             |
      | Clerk            |
      | Customer Support |

  Scenario Outline: Create FNOL for Loss Outside Policy Period
    And a valid policy is found during policy search
    When I as a "<role>" attempt to create an FNOL with loss date outside the policy effective period
    Then the system flags for coverage investigation
    And routes to special handling unit

    Examples:
      | role             |
      | Clerk            |
      | Customer Support |

  Scenario Outline: Create FNOL When Policy Cannot Be Located
    And no policy is found during policy search
    When I as a "<role>" create an FNOL with available information
    Then the FNOL is created as "Policy To Be Determined"
    And routes to policy verification team

    Examples:
      | role             |
      | Clerk            |
      | Customer Support |

  Scenario Outline: Create FNOL Exceeding Assignment Threshold
    And a valid policy with active coverage is found
    And the estimated loss amount exceeds standard assignment thresholds
    When I as a "<role>" create an FNOL with high-value loss details
    Then the FNOL is created and automatically escalated to senior adjuster or catastrophe team

    Examples:
      | role             |
      | Clerk            |
      | Customer Support |

  Scenario Outline: Create FNOL with Potential Fraud Indicators
    And a valid policy is found during policy search
    When I as a "<role>" create an FNOL that triggers fraud detection rules
    Then the FNOL is created with fraud investigation
    And routes to Special Investigation Unit

    Examples:
      | role             |
      | Clerk            |
      | Customer Support |


