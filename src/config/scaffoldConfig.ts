// src/config/scaffoldConfig.ts
/**
 * Local Step Scaffolding Configuration
 *
 * This configuration file controls the local scaffolding behavior.
 * NO EXTERNAL SERVICES OR API KEYS REQUIRED.
 */

export interface ScaffoldConfig {
  // Directory paths
  featuresDir: string;
  stepsDir: string;
  pagesDir: string;

  // Step generation preferences
  generateComments: boolean;
  includeExamples: boolean;
  groupByFeature: boolean;

  // File naming conventions
  stepFileTemplate: string; // e.g., "{feature}.steps.ts"

  // Local parsing rules
  parameterPatterns: {
    string: RegExp;
    number: RegExp;
    email: RegExp;
    url: RegExp;
    date: RegExp;
  };

  // Step template preferences
  defaultTimeout: number;
  includePageObjectImports: boolean;
  generateDataTables: boolean;
}

export const defaultConfig: ScaffoldConfig = {
  // Directories
  featuresDir: "src/features",
  stepsDir: "src/steps",
  pagesDir: "src/pages",

  // Generation preferences
  generateComments: true,
  includeExamples: true,
  groupByFeature: true,

  // Naming
  stepFileTemplate: "{feature}.steps.ts",

  // Local regex patterns for parameter detection
  parameterPatterns: {
    string: /"([^"]*)"/g,
    number: /\b(\d+)\b/g,
    email: /\b[\w.-]+@[\w.-]+\.\w+\b/g,
    url: /https?:\/\/[^\s]+/g,
    date: /\b\d{4}-\d{2}-\d{2}\b/g
  },

  // Template options
  defaultTimeout: 30000,
  includePageObjectImports: true,
  generateDataTables: false
};

// Local helper functions for parameter extraction
export class LocalParameterExtractor {
  static extractParameters(stepText: string, config: ScaffoldConfig): Array<{type: string, name: string}> {
    const params: Array<{type: string, name: string}> = [];
    let paramIndex = 1;

    // Extract string parameters
    const stringMatches = stepText.match(config.parameterPatterns.string);
    if (stringMatches) {
      stringMatches.forEach(() => {
        params.push({type: "string", name: `param${paramIndex++}`});
      });
    }

    // Extract numeric parameters
    const numberMatches = stepText.match(config.parameterPatterns.number);
    if (numberMatches) {
      numberMatches.forEach(() => {
        params.push({type: "number", name: `number${paramIndex++}`});
      });
    }

    // Extract email parameters
    const emailMatches = stepText.match(config.parameterPatterns.email);
    if (emailMatches) {
      emailMatches.forEach(() => {
        params.push({type: "string", name: `email${paramIndex++}`});
      });
    }

    return params;
  }

  static generateRegexPattern(stepText: string, config: ScaffoldConfig): string {
    let pattern = stepText
      // Escape regex special characters first
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      // Replace parameter patterns
      .replace(config.parameterPatterns.string, '"([^"]*)"')
      .replace(config.parameterPatterns.number, "(\\d+)")
      .replace(config.parameterPatterns.email, "([\\w.-]+@[\\w.-]+\\.\\w+)")
      .replace(config.parameterPatterns.url, "(https?:\\/\\/[^\\s]+)")
      .replace(config.parameterPatterns.date, "(\\d{4}-\\d{2}-\\d{2})");

    return `^${pattern}$`;
  }
}

// Template generators - all local, no external calls
export class LocalTemplateGenerator {
  static generateStepDefinition(
    keyword: string,
    stepText: string,
    params: Array<{type: string, name: string}>,
    config: ScaffoldConfig
  ): string {
    const paramList = params.map(p => `${p.name}: ${p.type}`).join(", ");
    const paramNames = params.map(p => p.name).join(", ");

    const template = `${keyword}("${stepText}", { timeout: ${config.defaultTimeout} }, async function (this: CustomWorld${paramList ? ", " + paramList : ""}) {
  // TODO: Implement step logic
  console.log("Executing step: ${stepText}"${paramNames ? `, "Parameters:", ${paramNames}` : ""});

  ${config.includeExamples ? this.generateExampleImplementation(keyword, stepText, params) : "// Add your implementation here"}

  throw new Error("Step '${stepText}' is not implemented yet");
});`;

    return template;
  }

  private static generateExampleImplementation(
    keyword: string,
    stepText: string,
    params: Array<{type: string, name: string}>
  ): string {
    // Generate contextual examples based on step keyword and text
    const lowerText = stepText.toLowerCase();

    if (keyword === "Given") {
      if (lowerText.includes("page") || lowerText.includes("visit")) {
        return `// Example: Navigate to a page
  // await this.page.goto("/example-page");
  // await this.page.waitForLoadState("networkidle");`;
      }
      if (lowerText.includes("user") || lowerText.includes("logged")) {
        return `// Example: Set up user state
  // await this.handleSSOLogin();
  // await expect(this.page.locator('[data-testid="user-menu"]')).toBeVisible();`;
      }
    }

    if (keyword === "When") {
      if (lowerText.includes("click") || lowerText.includes("select")) {
        return `// Example: User interaction
  // await this.page.locator('[data-testid="button"]').click();
  // await this.page.waitForLoadState("networkidle");`;
      }
      if (lowerText.includes("enter") || lowerText.includes("type") || lowerText.includes("fill")) {
        const stringParam = params.find(p => p.type === "string");
        return `// Example: Fill form field
  // await this.page.locator('[data-testid="input"]').fill(${stringParam?.name || "'value'"});`;
      }
    }

    if (keyword === "Then") {
      if (lowerText.includes("see") || lowerText.includes("display") || lowerText.includes("show")) {
        return `// Example: Verify visibility
  // await expect(this.page.locator('[data-testid="result"]')).toBeVisible();
  // await expect(this.page.locator('[data-testid="message"]')).toContainText("expected text");`;
      }
    }

    return `// Example: Basic implementation
  // await this.page.locator('[data-testid="element"]').click();
  // await expect(this.page.locator('[data-testid="result"]')).toBeVisible();`;
  }
}

// Load configuration from file or use defaults
export function loadScaffoldConfig(configPath?: string): ScaffoldConfig {
  if (configPath && fs.existsSync(configPath)) {
    try {
      const configFile = fs.readFileSync(configPath, "utf-8");
      const userConfig = JSON.parse(configFile);
      return { ...defaultConfig, ...userConfig };
    } catch (error) {
      console.warn(`⚠️ Could not load config from ${configPath}, using defaults`);
      return defaultConfig;
    }
  }

  return defaultConfig;
}

import fs from "fs";
