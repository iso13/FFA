@sso
Feature: Access SSO Site
  As an automation platform owner
  I want FeatureForgeAI to select the correct environment and establish SSO
  So that automation runs consistently across FMNE environments

  Scenario: Successfully access SSO protected site
    Given I go to "BillingCenter"
    Then I should be able to see the site for 15s
