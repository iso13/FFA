/**
 * FeatureForge AI — DOM Generator with Expanded Heuristics
 * Generates multiple features (Policy, Account, Claim, Billing, Navigation, Misc)
 * with multiple scenarios per feature.
 */

import { chromium } from "playwright";
import type { Page } from "playwright";
import fs from "fs";
import path from "path";

export class DOMGenerator {
  private browser: any;
  private page: Page | null = null;

  private ensurePage(): Page {
    if (!this.page) throw new Error("Page not initialized. Call analyzePage() first.");
    return this.page;
  }

  /**
   * Extract relevant elements from DOM
   */
  async analyzePage(url: string): Promise<any[]> {
    this.browser = await chromium.launch({ headless: true });
    this.page = await this.browser.newPage();
    await this.ensurePage().goto(url);

    const elements = await this.ensurePage().$$eval(
      "a, button, input, select, textarea, [role=button], [role=link], [role=menuitem], td, th, label, span, div.gw-label",
      (els) =>
        els.map((el) => {
          const id = el.getAttribute("id") || "";
          const aria = el.getAttribute("aria-label") || "";
          const text = (el.textContent || "").trim();
          const type = (el as HTMLInputElement).type || "";
          const label = text || aria || id;
          return { tag: el.tagName.toLowerCase(), id, label, type };
        })
    );

    return elements.filter((el) => {
      if (el.type === "hidden") return false;
      if (!el.label) return false;
      if (/csrf|gw-event|gw-util|fileuploadurl|locale|language/i.test(el.label)) return false;
      return true;
    });
  }

  private normalize(raw: string): string {
    return raw.replace(/[-_]/g, " ").replace(/\s+/g, " ").toLowerCase();
  }

  /**
   * Generate multiple grouped features
   */
  generateFeatures(elements: any[], outDir: string) {
    const groups: Record<string, string[]> = {
      policy: [],
      account: [],
      claim: [],
      billing: [],
      navigation: [],
      misc: [],
    };

    elements.forEach((el, idx) => {
      const raw = el.label || "";
      const norm = this.normalize(raw);

      // --- PolicyCenter
      if (/policy.*number/.test(norm)) {
        groups.policy.push(`Scenario: Search Policy by Policy Number
  When the Admin searches for a Policy using Policy Number`);
      } else if (/submission/.test(norm)) {
        groups.policy.push(`Scenario: Start a Submission
  When the Admin initiates a Submission`);
      } else if (/quote/.test(norm)) {
        groups.policy.push(`Scenario: Retrieve a Quote
  When the Admin retrieves a Quote`);
      }

      // --- Account
      else if (/account.*number/.test(norm)) {
        groups.account.push(`Scenario: Search Account by Account Number
  When the Admin searches for an Account using Account Number`);
      } else if (/producer/.test(norm)) {
        groups.account.push(`Scenario: Search by Producer Code
  When the Admin searches for a Producer`);
      }

      // --- Claims
      else if (/claim.*number/.test(norm)) {
        groups.claim.push(`Scenario: Search Claim by Claim Number
  When the Admin searches for a Claim using Claim Number`);
      } else if (/loss.*date/.test(norm)) {
        groups.claim.push(`Scenario: Search Claims by Loss Date
  When the Admin searches for Claims by Loss Date`);
      }

      // --- Billing
      else if (/invoice/.test(norm)) {
        groups.billing.push(`Scenario: Look up Invoice
  When the Admin searches for an Invoice`);
      } else if (/payment/.test(norm)) {
        groups.billing.push(`Scenario: Process Payment
  When the Admin initiates a Payment`);
      }

      // --- Navigation
      else if (
        el.tag === "a" ||
        el.tag === "button" ||
        /location|contacts|reinsurance|billing|account|policy/i.test(norm)
      ) {
        groups.navigation.push(`Scenario: Navigate to ${raw}
  When the Admin selects ${raw}`);
      }

      // --- Fallback
      else {
        groups.misc.push(`Scenario: Enter value in ${raw || "field " + idx}
  When the Admin provides a value for ${raw || "field " + idx}`);
      }
    });

    // Write each group into its own feature file
    Object.entries(groups).forEach(([name, scenarios]) => {
      if (scenarios.length === 0) return;

      const feature = `Feature: ${name} feature
Background:
  Given an Admin is logged into policyCenter

${scenarios.join("\n\n")}
`;

      const filePath = path.join(outDir, `${name}.feature`);
      fs.writeFileSync(filePath, feature, "utf8");
      console.log(`📝 Feature saved: ${filePath} (${scenarios.length} scenarios)`);
    });
  }

  async getPageTitle(): Promise<string> {
    return this.ensurePage().title();
  }

  async cleanup() {
    if (this.browser) await this.browser.close();
  }
}
