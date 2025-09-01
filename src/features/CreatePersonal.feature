Feature: Create A Policy
  As a Policy Admin
  I want to create new policies across multiple lines of business
  So that customers are insured with the appropriate policy type

  Scenario Outline: Create and issue a new policy for <LineOfBusiness>
    Given a "Policy Admin" is logged into "PolicyCenter"
    And the customer account exists with required personal details
    And underwriting data for <LineOfBusiness> eligibility is available
    When the Policy Admin starts a new policy transaction for line of business "<LineOfBusiness>"
    And enters policy details including effective date and coverage information
    And completes all required risk information for <LineOfBusiness>
    And requests a quote
    And the Policy Admin binds the policy
    Then the system should issue a <LineOfBusiness> policy successfully
    And the issued policy should appear in the customer’s account summary

    Examples:
      | LineOfBusiness       |
      | Personal Auto        |
      | Recreational Vehicle |
      | Motor Cycle          |
      | Farm                 |
      | Town                 |

  Scenario: Create and issue a Personal Umbrella policy
    Given a "Policy Admin" is logged into "PolicyCenter"
    And the customer account exists with required personal details
    And the customer has at least one eligible underlying Auto or Home policy
    And underwriting data for Personal Umbrella eligibility is available
    When the Policy Admin starts a new policy transaction for line of business "Personal Umbrella"
    And enters umbrella policy details including effective date and liability coverage limits
    And associates required underlying policies for eligibility
    And completes additional risk information specific to umbrella coverage
    And requests a quote
    And the Policy Admin binds the policy
    Then the system should issue the Personal Umbrella policy successfully
    And the issued policy should appear in the customer’s account summary
