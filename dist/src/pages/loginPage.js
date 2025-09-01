// src/pages/loginPage.ts
/**
 * FeatureForge AI
 * Copyright (c) 2024–2025 David Tran
 * Licensed under the Business Source License 1.1
 * See LICENSE.txt for full terms
 * Change Date: January 1, 2029 (license converts to MIT)
 * Contact: davidtran@featuregen.ai
 */
export class LoginPage {
    page;
    constructor(page) {
        this.page = page;
    }
    async goto() {
        await this.page.goto("https://your-app-url.com/login");
    }
    async clickForgotPassword() {
        await this.page.click("text=Forgot password");
    }
    async enterEmail(email) {
        await this.page.fill('input[type="email"]', email);
    }
    async clickResetPassword() {
        await this.page.click("text=Reset password");
    }
    async enterNewPassword(password) {
        await this.page.fill('input[name="newPassword"]', password);
    }
    async confirmNewPassword(password) {
        await this.page.fill('input[name="confirmPassword"]', password);
    }
    async clickChangePassword() {
        await this.page.click("text=Change password");
    }
    async getConfirmationMessage() {
        const message = await this.page.textContent(".confirmation-message");
        if (!message)
            throw new Error("Confirmation message not found");
        return message;
    }
    async login(email, password) {
        await this.page.fill('input[type="email"]', email);
        await this.page.fill('input[type="password"]', password);
        await this.page.click("text=Login");
    }
    async isLoggedIn() {
        return ((await this.page.isVisible("text=Welcome")) ||
            this.page.url().includes("/dashboard"));
    }
}
