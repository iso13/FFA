// src/pages/BasePage.ts
/**
 * FeatureForge AI
 * Copyright (c) 2024–2025 David Tran
 * Licensed under the Business Source License 1.1
 * See LICENSE.txt for full terms
 * Change Date: January 1, 2029 (license converts to MIT)
 * Contact: davidtran@featuregen.ai
 */
export class BasePage {
    page;
    constructor(page) {
        this.page = page;
    }
    /**
     * Navigates to a given URL.
     */
    async goto(url) {
        await this.page.goto(url);
    }
    /**
     * Waits for full page load (network idle).
     */
    async waitForLoad() {
        await this.page.waitForLoadState("networkidle");
    }
    /**
     * Checks if a locator is visible on the page.
     */
    async isVisible(locator) {
        return locator.isVisible();
    }
    /**
     * Gets the current page title.
     */
    async getTitle() {
        return this.page.title();
    }
    /**
     * Captures a full-page screenshot to `reports/screenshots/`.
     * The `name` param should not include the `.png` extension.
     */
    async captureScreenshot(name) {
        const path = `reports/screenshots/${name}.png`;
        await this.page.screenshot({ path, fullPage: true });
        console.log(`🖼️ Screenshot captured: ${path}`);
    }
}
