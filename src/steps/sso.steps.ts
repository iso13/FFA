// step-definitions/sso-steps.ts
import { Given, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { CustomWorld } from '../support/world.ts';
import { getBaseURL, type GwApp } from '../support/environments.ts';

// Updated step to support both direct URLs and environment aliases
Given('I go to {string}', async function (this: CustomWorld, urlOrApp: string) {
  let targetUrl: string;

  // Check if it's an app alias or direct URL
  try {
    // Try to resolve as an app alias first
    targetUrl = getBaseURL(urlOrApp as GwApp, { trailingSlash: false });
    console.log(`Resolved app '${urlOrApp}' to: ${targetUrl}`);
  } catch (error) {
    // If not an app alias, treat as direct URL
    targetUrl = urlOrApp;
    console.log(`Using direct URL: ${targetUrl}`);
  }

  console.log(`Navigating to: ${targetUrl}`);

  await this.page.goto(targetUrl);
  await this.page.waitForLoadState('networkidle');

  // Check if we're redirected to an SSO login page
  const currentUrl = this.page.url();
  console.log(`Current URL after navigation: ${currentUrl}`);

  const isOnSSOPage = currentUrl.includes('okta.com') ||
                      currentUrl.includes('login') ||
                      currentUrl.includes('sso') ||
                      await this.page.locator('[data-testid="okta-signin-username"]').isVisible().catch(() => false) ||
                      await this.page.locator('input[name="username"]').isVisible().catch(() => false) ||
                      await this.page.locator('#idp-discovery-username').isVisible().catch(() => false);

  if (isOnSSOPage) {
    console.log('SSO login page detected, handling authentication...');
    await this.handleSSOLogin();
  } else {
    console.log('Already authenticated or no SSO required');
  }
});

Then('I should be able to see the site for {int}s', async function (this: CustomWorld, seconds: number) {
  console.log(`Verifying site access for ${seconds} seconds...`);

  // Verify we're successfully authenticated and on the correct site
  const currentUrl = this.page.url();
  console.log(`Final URL: ${currentUrl}`);

  // More flexible URL check for Guidewire applications
  const isOnGuidewireApp = currentUrl.includes('guidewire') ||
                           currentUrl.includes('BillingCenter') ||
                           currentUrl.includes('ClaimCenter') ||
                           currentUrl.includes('PolicyCenter') ||
                           /testSSO|your-actual-domain/.test(currentUrl);

  if (!isOnGuidewireApp) {
    throw new Error(`Expected to be on a Guidewire application, but current URL is: ${currentUrl}`);
  }

  // Wait for the page to be fully loaded
  await this.page.waitForLoadState('networkidle');

  // Verify some content is visible (adjust selector to match your site)
  await expect(this.page.locator('body')).toBeVisible();

  // Optional: Check for Guidewire-specific elements
  const guidewireElements = [
    'header',
    'nav',
    '.dashboard',
    '[data-gw-role]', // Common Guidewire attribute
    '.gw-action', // Common Guidewire class
    'title:has-text("Guidewire")',
  ];

  let elementFound = false;
  for (const selector of guidewireElements) {
    if (await this.page.locator(selector).isVisible().catch(() => false)) {
      console.log(`Found Guidewire element: ${selector}`);
      elementFound = true;
      break;
    }
  }

  if (!elementFound) {
    console.log('No specific Guidewire elements found, but page loaded successfully');
  }

  // Wait for the specified duration
  console.log(`Waiting ${seconds} seconds to observe the site...`);
  await this.page.waitForTimeout(seconds * 1000);

  console.log(`Successfully accessed SSO site for ${seconds} seconds`);
});
