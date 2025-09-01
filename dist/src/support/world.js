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
import { BasePage } from "../pages/BasePage";
import { DefaultPage } from "../pages/defaultPage";
class PlaywrightWorld extends World {
    browser;
    context;
    page;
    basePage;
    testSpan;
    stepSpan;
    scenarioName = "";
    featureName = "";
    pickle;
    a11yResults;
    lastSummaryOutput;
    email = "";
    resetLink = "";
    newPassword = "";
    userId;
    accessApi;
    fundAgreements;
    investors;
    capitalCalls;
    notificationLogs;
    serviceDown;
    inputSample;
    modelOutput;
    baselineOutput = 0.5;
    model;
    audioStream;
    emr;
    healthAgent;
    async launchBrowser(options = {}) {
        const { chromium } = await import("playwright");
        const headlessEnv = process.env.HEADLESS?.toLowerCase() === "true";
        const headless = options.headless ?? headlessEnv ?? false;
        const slowMo = options.slowMo ?? 100;
        this.browser = await chromium.launch({ headless, slowMo });
        this.context = await this.browser.newContext({
            ...options,
            permissions: ["microphone"],
            viewport: { width: 1280, height: 800 },
        });
        this.page = await this.context.newPage();
        this.basePage = new DefaultPage(this.page);
        console.log(`Browser launched with headless=${headless}`);
    }
}
setWorldConstructor(PlaywrightWorld);
