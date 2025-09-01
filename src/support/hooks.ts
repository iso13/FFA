// src/support/hooks.ts
/**
 * FeatureForge AI
 * Copyright (c) 2024–2025 David Tran
 * Licensed under the Business Source License 1.1
 * See LICENSE.txt for full terms
 * Change Date: January 1, 2029 (license converts to MIT)
 * Contact: davidtran@featuregen.ai
 */

// SPDX-License-Identifier: BSL-1.1

import {
  Before,
  After,
  BeforeStep,
  AfterStep,
  Status,
  AfterAll,
  setDefaultTimeout,
} from "@cucumber/cucumber";
import type { ITestCaseHookParameter } from "@cucumber/cucumber";
import type { CustomWorld } from "./world.ts";
import * as tracerModule from "./tracer.ts";
import * as path from "path";
import * as fs from "fs";
import { format } from "date-fns";

// Increased timeout for SSO flows - certificate selection can take time
setDefaultTimeout(60_000);

const { tracer, shutdownTelemetry } = tracerModule;

const isTracingEnabled = process.env.ENABLE_TRACING === "true";
const isVerbose = process.env.VERBOSE === "true";

if (isVerbose) {
  console.log(`OpenTelemetry is ${isTracingEnabled ? "enabled" : "disabled"}`);
}

Before(async function (this: CustomWorld, scenario: ITestCaseHookParameter) {
  this.pickle = scenario.pickle;
  this.scenarioName = scenario.pickle.name || "Unknown Scenario";

  if (scenario.gherkinDocument?.feature?.name) {
    this.featureName = scenario.gherkinDocument.feature.name;
  } else if (scenario.pickle.uri) {
    const fileName = path.basename(scenario.pickle.uri, ".feature");
    this.featureName = fileName
      .split(/[-_]/)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  } else {
    this.featureName = "Unknown Feature";
  }

  const hasNoBrowserTag = scenario.pickle.tags.some(
    (tag) => tag.name === "@no-browser",
  );

  const hasSSOTag = scenario.pickle.tags.some(
    (tag) => tag.name === "@sso",
  );

  this.healthAgent = {
    transcribe: async (stream: any) =>
      `Transcribed summary of stream ${stream.room}`,
    extractClinicalData: async () => ({
      symptoms: ["fatigue", "fever"],
      history: "Patient reports 3 days of flu-like symptoms",
      plan: "Rest and fluids recommended",
    }),
    tagICD10: async () => ({ codes: ["R53.83", "R50.9"] }),
  };

  try {
    if (isTracingEnabled) {
      const spanName = `Feature: ${this.featureName} - Scenario: ${this.scenarioName}`;
      this.testSpan = tracer.startSpan(spanName);
      this.testSpan.setAttribute("cucumber.feature", this.featureName);
      this.testSpan.setAttribute("cucumber.scenario", this.scenarioName);
      this.testSpan.setAttribute(
        "cucumber.tags",
        JSON.stringify(scenario.pickle.tags?.map((t) => t.name) || []),
      );
      this.testSpan.setAttribute("test.framework", "cucumber");
      this.testSpan.setAttribute(
        "browser",
        hasNoBrowserTag ? "none" : "playwright",
      );

      // Add SSO-specific attributes
      if (hasSSOTag) {
        this.testSpan.setAttribute("test.type", "sso");
        this.testSpan.setAttribute("sso.username", process.env.SSO_USERNAME || "dtran@fmne.com");
      }
    }

    if (hasNoBrowserTag) return;

    // Enhanced context options for SSO scenarios
    const contextOptions = {
      headless: false,
      // Add extra permissions that might be needed for SSO
      permissions: ["microphone", "camera"],
      // Certificate trust settings
      ignoreHTTPSErrors: process.env.IGNORE_CERTIFICATE_ERRORS === 'true',
    };

    if (isVerbose && hasSSOTag) {
      console.log(`SSO scenario detected: ${this.scenarioName}`);
      console.log(`SSO Username: ${process.env.SSO_USERNAME || "dtran@fmne.com"}`);
    }

    await this.launchBrowser(contextOptions);

    if (!this.page) {
      throw new Error("Page is still undefined after launching browser");
    }

    // Pre-check for existing auth state for SSO scenarios
    if (hasSSOTag && isVerbose) {
      try {
        const authStateExists = await fs.promises.access('auth-state.json').then(() => true).catch(() => false);
        console.log(`Auth state file exists: ${authStateExists}`);
        if (authStateExists) {
          const stats = await fs.promises.stat('auth-state.json');
          console.log(`Auth state last modified: ${stats.mtime.toISOString()}`);
        }
      } catch (error) {
        console.log(`Could not check auth state: ${error}`);
      }
    }

  } catch (error) {
    console.error("Browser initialization failed:", error);

    // Enhanced error logging for SSO scenarios
    if (hasSSOTag) {
      console.error("SSO scenario browser initialization failed");
      console.error("This might be due to:");
      console.error("  - Network connectivity issues");
      console.error("  - Invalid auth state file");
      console.error("  - Browser permissions");
    }

    throw error;
  }
});

BeforeStep(function (this: CustomWorld, step) {
  if (isVerbose) console.log(`Starting step: ${step.pickleStep.text}`);

  // Enhanced logging for SSO-related steps
  const isSSORStep = step.pickleStep.text.toLowerCase().includes('sso') ||
                     step.pickleStep.text.toLowerCase().includes('login') ||
                     step.pickleStep.text.toLowerCase().includes('auth');

  if (isSSORStep && isVerbose) {
    console.log(`SSO-related step detected: ${step.pickleStep.text}`);
  }

  try {
    if (isTracingEnabled && tracer) {
      this.stepSpan = tracer.startSpan(
        `${this.featureName} - ${step.pickleStep.text}`,
        {
          attributes: {
            "cucumber.feature": this.featureName,
            "cucumber.step": step.pickleStep.text,
            "cucumber.scenario": this.scenarioName,
            "test.framework": "cucumber",
            "step.type": isSSORStep ? "sso" : "regular",
          },
        },
      );
    }
  } catch (err) {
    console.warn("Failed to create step span:", err);
  }
});

AfterStep(function (this: CustomWorld, step) {
  try {
    if (isTracingEnabled && this.stepSpan) {
      // Add step result to span
      this.stepSpan.setAttribute("step.status", "completed");
      this.stepSpan.end();
    }
  } catch (err) {
    console.warn("Failed to end step span:", err);
  }

  // Log current URL after SSO-related steps for debugging
  const isSSORStep = step.pickleStep?.text?.toLowerCase().includes('sso') ||
                     step.pickleStep?.text?.toLowerCase().includes('login') ||
                     step.pickleStep?.text?.toLowerCase().includes('auth');

  if (isSSORStep && this.page && isVerbose) {
    const currentUrl = this.page.url();
    console.log(`URL after SSO step: ${currentUrl}`);
  }
});

After(
  { timeout: 45_000 }, // Increased timeout for SSO scenarios
  async function (this: CustomWorld, scenario: ITestCaseHookParameter) {
    const isFailed = scenario.result?.status === Status.FAILED;
    const hasNoBrowserTag = scenario.pickle.tags.some(
      (tag) => tag.name === "@no-browser",
    );
    const hasSSOTag = scenario.pickle.tags.some(
      (tag) => tag.name === "@sso",
    );

    if (isTracingEnabled && this.testSpan) {
      this.testSpan.setAttribute(
        "test.status",
        scenario.result?.status || "unknown",
      );

      // Add final URL for SSO scenarios
      if (hasSSOTag && this.page) {
        this.testSpan.setAttribute("final.url", this.page.url());
      }

      this.testSpan.end();
    }

    // Enhanced screenshot capture for failed SSO scenarios
    if (isFailed && this.page && !hasNoBrowserTag) {
      const timestamp = format(new Date(), "yyyyMMdd-HHmmss");
      const screenshotPath = path.join(
        "reports/screenshots",
        `${this.featureName?.replace(/\s+/g, "_")}_${this.scenarioName?.replace(/\s+/g, "_")}_${timestamp}.png`,
      );

      try {
        await fs.promises.mkdir(path.dirname(screenshotPath), {
          recursive: true,
        });

        // Capture full page screenshot for SSO scenarios to see any auth prompts
        await this.page.screenshot({
          path: screenshotPath,
          fullPage: true,
          // Capture any modals or popups that might be present
          animations: "disabled"
        });

        const imageBuffer = await fs.promises.readFile(screenshotPath);
        this.attach(imageBuffer.toString("base64"), "image/png");

        if (hasSSOTag) {
          console.log(`SSO failure screenshot saved: ${screenshotPath}`);
          console.log(`Final URL: ${this.page.url()}`);
        }

      } catch (err) {
        console.error("Failed to capture or attach screenshot:", err);
      }
    }

    // Save auth state after successful SSO scenarios
    if (!isFailed && hasSSOTag && this.context && !hasNoBrowserTag) {
      try {
        await this.context.storageState({ path: 'auth-state.json' });
        if (isVerbose) {
          console.log(`Auth state saved after successful SSO scenario`);
        }
      } catch (err) {
        console.warn("Failed to save auth state:", err);
      }
    }

    // Enhanced cleanup with better error handling
    try {
      if (this.page && !hasNoBrowserTag) {
        // Log final state for SSO scenarios
        if (hasSSOTag && isVerbose) {
          console.log(`Closing SSO scenario. Final URL: ${this.page.url()}`);
        }
        await this.page.close();
      }
      if (this.context && !hasNoBrowserTag) await this.context.close();
      if (this.browser && !hasNoBrowserTag) await this.browser.close();
    } catch (err) {
      console.warn("Failed to close browser resources:", err);
    }
  },
);

AfterAll(async function () {
  if (isVerbose) {
    console.log("All tests complete, shutting down OpenTelemetry...");

    // Clean up auth state file if requested
    if (process.env.CLEANUP_AUTH_STATE === "true") {
      try {
        await fs.promises.unlink('auth-state.json');
        console.log("Cleaned up auth state file");
      } catch (err) {
        console.log("Could not clean up auth state file:", err);
      }
    }
  }

  try {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    await shutdownTelemetry();
    setTimeout(() => process.exit(0), 1000);
  } catch (err) {
    console.error("Error shutting down OpenTelemetry:", err);
    setTimeout(() => process.exit(1), 100);
  }
});
