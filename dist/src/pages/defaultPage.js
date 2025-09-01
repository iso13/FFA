// src/pages/defaultPage.ts
/**
 * FeatureForge AI
 * Copyright (c) 2024–2025 David Tran
 * Licensed under the Business Source License 1.1
 * See LICENSE.txt for full terms
 * Change Date: January 1, 2029 (license converts to MIT)
 * Contact: davidtran@featuregen.ai
 */
import { BasePage } from "./BasePage";
export class DefaultPage extends BasePage {
    constructor(page) {
        super(page);
    }
    getUrl() {
        return "about:blank";
    }
}
