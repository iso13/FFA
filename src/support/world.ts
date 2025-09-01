// src/support/world.ts
/**
 * FeatureForge AI
 * Copyright (c) 2024–2025 David Tran
 * Licensed under the Business Source License 1.1
 * See LICENSE.txt for full terms
 * Change Date: January 1, 2029 (license converts to MIT)
 * Contact: davidtran@featuregen.ai
 */

// SPDX-License-Identifier: BSL-1.1

import { setWorldConstructor, World } from "@cucumber/cucumber";
import type {
  Browser,
  BrowserContext,
  Page,
  LaunchOptions,
  BrowserContextOptions,
} from "playwright";
import type { Span } from "@opentelemetry/api";
import { BasePage } from "../pages/BasePage.ts";
import { DefaultPage } from "../pages/defaultPage.ts";
import type { AccessAPI } from "../types/access-api.ts";

export interface MLModel {
  predict: (input: any) => number;
}

export interface CustomWorld extends World {
  browser: Browser;
  context: BrowserContext;
  page: Page;
  basePage: BasePage;
  testSpan?: Span;
  stepSpan?: Span;
  scenarioName: string;
  aiSummary?: string;
  featureName: string;
  pickle: any;
  a11yResults?: any;
  lastSummaryOutput?: string;

  email?: string;
  resetLink?: string;
  newPassword?: string;
  userId?: string;

  accessApi?: AccessAPI;

  launchBrowser(options?: LaunchOptions & BrowserContextOptions): Promise<void>;

  fundAgreements?: any[];
  investors?: any[];
  capitalCalls?: any[];
  notificationLogs?: any[];
  serviceDown?: boolean;

  inputSample?: {
    demographic: string;
    attributes: { income: number; age: number };
  };
  modelOutput?: number;
  baselineOutput?: number;
  model?: MLModel;

  audioStream?: any;
  emr?: {
    status?: string;
    storeVisitSummary: (summary: any) => Promise<{ success: boolean }>;
  };
  healthAgent?: {
    transcribe: (stream: any) => Promise<string>;
    extractClinicalData: (summary: string) => Promise<any>;
    tagICD10: (data: any) => Promise<any>;
  };

  // SSO Helper Methods
  handleSSOLogin(): Promise<void>;
  handlePasswordlessSSOLogin(username: string): Promise<void>;
  handleCertificateSelection(): Promise<void>;
}

class PlaywrightWorld extends World implements CustomWorld {
  browser!: Browser;
  context!: BrowserContext;
  page!: Page;
  basePage!: BasePage;
  testSpan?: Span;
  stepSpan?: Span;
  scenarioName: string = "";
  featureName: string = "";
  pickle: any;
  a11yResults?: any;
  lastSummaryOutput?: string;

  email: string = "";
  resetLink: string = "";
  newPassword: string = "";
  userId?: string;
  accessApi?: AccessAPI;

  fundAgreements?: any[];
  investors?: any[];
  capitalCalls?: any[];
  notificationLogs?: any[];
  serviceDown?: boolean;

  inputSample?: {
    demographic: string;
    attributes: { income: number; age: number };
  };
  modelOutput?: number;
  baselineOutput: number = 0.5;
  model?: MLModel;

  audioStream?: any;
  emr?: {
    status?: string;
    storeVisitSummary: (summary: any) => Promise<{ success: boolean }>;
  };
  healthAgent?: {
    transcribe: (stream: any) => Promise<string>;
    extractClinicalData: (summary: string) => Promise<any>;
    tagICD10: (data: any) => Promise<any>;
  };

  async launchBrowser(
    options: LaunchOptions & BrowserContextOptions = {},
  ): Promise<void> {
    const { chromium } = await import("playwright");
    const headlessEnv = process.env.HEADLESS?.toLowerCase() === "true";
    const headless = options.headless ?? headlessEnv ?? false;
    const slowMo = options.slowMo ?? 100;

    this.browser = await chromium.launch({ headless, slowMo });

    // Try to use stored auth state if available
    let contextOptions: BrowserContextOptions = {
      ...options,
      permissions: ["microphone"],
      viewport: { width: 1280, height: 800 },
    };

    try {
      // Attempt to load existing auth state
      contextOptions = {
        ...contextOptions,
        storageState: 'auth-state.json'
      };
      this.context = await this.browser.newContext(contextOptions);
      console.log('✅ Loaded existing authentication state');
    } catch (error) {
      // If no auth state exists, create context without it
      console.log('No existing auth state found, creating fresh context');
      this.context = await this.browser.newContext({
        ...options,
        permissions: ["microphone"],
        viewport: { width: 1280, height: 800 },
      });
    }

    this.page = await this.context.newPage();
    this.basePage = new DefaultPage(this.page);
    console.log(`Browser launched with headless=${headless}`);
  }

  // SSO Helper Methods
  async handleSSOLogin(): Promise<void> {
    const username = process.env.SSO_USERNAME || 'dtran@fmne.com';
    console.log(`🔐 Initiating SSO login for: ${username}`);
    await this.handlePasswordlessSSOLogin(username);
  }

  async handlePasswordlessSSOLogin(username: string): Promise<void> {
    console.log(`Handling passwordless SSO login for: ${username}`);

    // Check if we're on Microsoft Azure SSO
    const currentUrl = this.page.url();
    const isMicrosoftSSO = currentUrl.includes('microsoftonline.com');

    if (isMicrosoftSSO) {
      console.log('🔵 Microsoft Azure SSO detected');

      // Look for username field in Microsoft login
      const usernameFieldExists = await this.page.locator('input[name="loginfmt"], input[type="email"], #i0116').isVisible().catch(() => false);

      if (usernameFieldExists) {
        console.log('👤 Microsoft username field detected, filling in email...');
        const usernameField = this.page.locator('input[name="loginfmt"], input[type="email"], #i0116').first();
        await usernameField.fill(username);

        // Click Next button
        const nextButton = this.page.locator('#idSIButton9, input[value="Next"], button:has-text("Next")').first();
        if (await nextButton.isVisible()) {
          console.log('➡️ Clicking Microsoft Next button...');
          await nextButton.click();
          await this.page.waitForLoadState('networkidle');
        }
      }

      // Handle Microsoft MFA/Certificate selection
      await this.handleMicrosoftAuthentication();
    } else {
      // Handle other SSO providers (Okta, etc.)
      const usernameFieldExists = await this.page.locator('#okta-signin-username, input[name="username"], #idp-discovery-username').isVisible().catch(() => false);

      if (usernameFieldExists) {
        console.log('👤 Username field detected, filling in email...');
        const usernameField = this.page.locator('#okta-signin-username, input[name="username"], #idp-discovery-username').first();
        await usernameField.fill(username);

        const nextButton = this.page.locator('input[value="Next"], button:has-text("Next"), button:has-text("Continue"), #okta-signin-submit').first();
        if (await nextButton.isVisible()) {
          console.log('➡️ Clicking Next/Continue button...');
          await nextButton.click();
        }
      }
    }

    // Wait for SSO redirect or certificate prompt
    await this.page.waitForLoadState('networkidle');

    // Handle certificate selection if prompted
    await this.handleCertificateSelection();

    // Wait for final redirect back to the application
    await this.page.waitForLoadState('networkidle');

    // Save auth state for future tests
    try {
      await this.context.storageState({ path: 'auth-state.json' });
      console.log('💾 Authentication state saved successfully');
    } catch (error) {
      console.log('⚠️ Could not save auth state:', error);
    }
  }

  async handleMicrosoftAuthentication(): Promise<void> {
    console.log('🔵 Handling Microsoft authentication flow...');

    // Wait a bit for Microsoft to process
    await this.page.waitForTimeout(3000);

    // Check for various Microsoft authentication prompts
    const authPrompts = [
      'text=/sign.*in.*with.*certificate/i',
      'text=/use.*certificate/i',
      'text=/verify.*identity/i',
      'button:has-text("Yes")',
      'button:has-text("Continue")',
      '#idBtn_Back',
      '.sign-in-button'
    ];

    for (const selector of authPrompts) {
      const element = this.page.locator(selector);
      if (await element.isVisible().catch(() => false)) {
        console.log(`🖱️ Found Microsoft prompt: ${selector}`);
        try {
          await element.click();
          await this.page.waitForLoadState('networkidle');
          console.log('✅ Microsoft prompt handled');
          break;
        } catch (error) {
          console.log(`⚠️ Could not click ${selector}: ${error}`);
        }
      }
    }

    // Check for MFA prompt
    const mfaPrompts = [
      'text=/approve.*request/i',
      'text=/mobile.*app/i',
      'text=/phone/i',
      '#idDiv_SAOTCC_Description'
    ];

    for (const selector of mfaPrompts) {
      if (await this.page.locator(selector).isVisible().catch(() => false)) {
        console.log('📱 Microsoft MFA detected - waiting for user approval...');
        console.log('👆 Please approve the request on your mobile device or enter the code');

        // Wait up to 2 minutes for MFA completion
        try {
          await this.page.waitForFunction(
            () => !window.location.href.includes('microsoftonline.com'),
            { timeout: 120000 }
          );
          console.log('✅ Microsoft MFA completed');
        } catch (error) {
          console.log('⏰ MFA timeout - you may need to complete authentication manually');
        }
        break;
      }
    }
  }

  async handleCertificateSelection(): Promise<void> {
    console.log('🔍 Checking for certificate selection...');

    // Check if we're still on an authentication page after a reasonable wait
    await this.page.waitForTimeout(2000);

    const currentUrl = this.page.url();
    console.log(`📍 Current URL: ${currentUrl}`);

    // Handle Microsoft-specific certificate/MFA flows
    if (currentUrl.includes('microsoftonline.com')) {
      console.log('🔵 Microsoft authentication page detected');

      // Look for Microsoft-specific authentication elements
      const msAuthElements = [
        'text=/approve.*request/i',
        'text=/sign.*in.*with.*certificate/i',
        'text=/verify.*identity/i',
        'text=/multi.*factor/i',
        'text=/additional.*security/i',
        'button:has-text("Yes")',
        'button:has-text("Continue")',
        'button:has-text("Approve")',
        'input[value="Continue"]',
        '#idSIButton9'
      ];

      for (const selector of msAuthElements) {
        const element = this.page.locator(selector);
        if (await element.isVisible().catch(() => false)) {
          console.log(`🖱️ Found Microsoft auth element: ${selector}`);
          try {
            await element.click();
            await this.page.waitForLoadState('networkidle');
            console.log('✅ Microsoft auth element clicked');
            break;
          } catch (error) {
            console.log(`⚠️ Could not interact with ${selector}`);
          }
        }
      }

      // Wait for Microsoft authentication to complete
      console.log('⏳ Waiting for Microsoft authentication to complete...');
      console.log('📱 If prompted, please approve on your mobile device or enter verification code');

      try {
        await this.page.waitForFunction(
          () => !window.location.href.includes('microsoftonline.com') &&
                !window.location.href.includes('login'),
          { timeout: 90000 } // 1.5 minutes for MFA
        );
        console.log('✅ Microsoft authentication completed successfully');
      } catch (error) {
        console.log('⏰ Microsoft authentication timeout - may need manual completion');
        console.log('👆 Please complete any pending authentication steps');

        // Give additional time for manual completion
        await this.page.waitForTimeout(30000);

        const finalUrl = this.page.url();
        if (!finalUrl.includes('microsoftonline.com') && !finalUrl.includes('login')) {
          console.log('✅ Authentication appears to have completed');
        } else {
          console.log('⚠️ Still on authentication page - may need manual intervention');
        }
      }
    } else if (currentUrl.includes('okta.com') || currentUrl.includes('login') || currentUrl.includes('auth') || currentUrl.includes('sso')) {
      console.log('🔐 Still on authentication page - certificate selection may be required');
      console.log('⏳ Waiting for certificate authentication to complete...');

      // Wait for up to 45 seconds for certificate auth to complete
      try {
        await this.page.waitForFunction(
          () => !window.location.href.includes('okta.com') &&
                !window.location.href.includes('login') &&
                !window.location.href.includes('auth'),
          { timeout: 45000 }
        );
        console.log('✅ Certificate authentication completed successfully');
      } catch (error) {
        console.log('⏰ Certificate selection timeout - may need manual intervention');
        // Don't throw error, let the test continue and handle in the step
      }
    } else {
      console.log('✅ Not on authentication page - proceeding...');
    }
  }
}

setWorldConstructor(PlaywrightWorld);
