// src/simulators/device-simulator.ts
/**
 * FeatureForge AI
 * Copyright (c) 2024–2025 David Tran
 * Licensed under the Business Source License 1.1
 * See LICENSE.txt for full terms
 * Change Date: January 1, 2029 (license converts to MIT)
 * Contact: davidtran@featuregen.ai
 */
// SPDX-License-Identifier: BSL-1.1
export class HeartRateSimulator {
    heartRate = 75;
    alert = null;
    simulate(bpm) {
        this.heartRate = bpm;
        if (bpm > 120) {
            this.alert = "ALERT_HIGH_HEART_RATE";
            return { alert: this.alert, status: "ALERT" };
        }
        else {
            this.alert = null;
            return { alert: null, status: "NORMAL" };
        }
    }
    getLastAlert() {
        return this.alert;
    }
}
