// src/scripts/scaffoldSteps.ts
/**
 * FeatureForge AI - LOCAL Step Definition Scaffolder
 * Copyright (c) 2024–2025 David Tran
 * Licensed under the Business Source License 1.1
 * See LICENSE.txt for full terms
 * Change Date: January 1, 2029 (license converts to MIT)
 * Contact: davidtran@featuregen.ai
 *
 * This script performs LOCAL analysis and generation only.
 * No external API calls or AI services are used.
 */

// SPDX-License-Identifier: BSL-1.1

import fs from "fs";
import path from "path";
import inquirer from "inquirer";
import { glob } from "glob";

interface StepContext {
  isBackground: boolean;
  isScenarioOutline: boolean;
  scenarioName: string;
}

interface StepInfo {
  keyword: string;
  text: string;
  regex: string;
  paramNames: string[];
  feature: string;
  context?: StepContext;
}

class StepScaffolder {
  private featuresDir: string;
  private stepsDir: string;
  private existingSteps: Set<string> = new Set();

  constructor(featuresDir: string = "src/features", stepsDir: string = "src/steps") {
    this.featuresDir = path.resolve(featuresDir);
    this.stepsDir = path.resolve(stepsDir);
  }

  // Main scaffolding method - processes all feature files
  async scaffold(): Promise<void> {
    console.log("🚀 Starting step definition scaffolding...");

    // Ensure steps directory exists
    if (!fs.existsSync(this.stepsDir)) {
      fs.mkdirSync(this.stepsDir, { recursive: true });
    }

    // Load existing steps to avoid duplicates
    await this.loadExistingSteps();

    // Find all feature files
    const featureFiles = await this.findAllFeatureFiles();

    if (featureFiles.length === 0) {
      console.log("❌ No feature files found in", this.featuresDir);
      return;
    }

    console.log(`📁 Found ${featureFiles.length} feature file(s)`);

    // Process all feature files
    await this.processFeatureFiles(featureFiles);
  }

  // Scaffold specific file
  async scaffoldSpecificFile(fileName: string): Promise<void> {
    console.log(`🎯 Scaffolding specific file: ${fileName}`);

    const fullPath = path.join(this.featuresDir, fileName);

    if (!fs.existsSync(fullPath)) {
      console.error(`❌ Feature file not found: ${fullPath}`);
      return;
    }

    // Ensure steps directory exists
    if (!fs.existsSync(this.stepsDir)) {
      fs.mkdirSync(this.stepsDir, { recursive: true });
    }

    // Load existing steps
    await this.loadExistingSteps();

    // Process the single file
    await this.processFeatureFiles([fullPath]);
  }

  // Interactive file selection
  async scaffoldFromMenu(): Promise<void> {
    console.log("📋 Interactive file selection...");

    const featureFiles = await this.findAllFeatureFiles();

    if (featureFiles.length === 0) {
      console.log("❌ No feature files found in", this.featuresDir);
      return;
    }

    // Create choices with relative paths
    const choices = featureFiles.map(file => ({
      name: path.relative(this.featuresDir, file),
      value: file
    }));

    const answers = await inquirer.prompt([
      {
        type: "checkbox",
        name: "selectedFiles",
        message: "Select feature files to scaffold:",
        choices: choices,
        validate: (input: any) => {
          if (!input || input.length === 0) return "Please select at least one file";
          return true;
        }
      }
    ]);

    console.log(`🎯 Processing ${answers.selectedFiles.length} selected file(s)`);

    // Ensure steps directory exists
    if (!fs.existsSync(this.stepsDir)) {
      fs.mkdirSync(this.stepsDir, { recursive: true });
    }

    // Load existing steps
    await this.loadExistingSteps();

    // Process selected files
    await this.processFeatureFiles(answers.selectedFiles);
  }

  // Find all feature files in the features directory
  private async findAllFeatureFiles(): Promise<string[]> {
    const pattern = path.join(this.featuresDir, "**/*.feature");
    return glob(pattern);
  }

  // Load existing step definitions to avoid duplicates
  private async loadExistingSteps(): Promise<void> {
    const stepFiles = await glob(path.join(this.stepsDir, "**/*.ts"));

    for (const stepFile of stepFiles) {
      const content = fs.readFileSync(stepFile, "utf-8");
      const stepMatches = content.match(/(Given|When|Then)\s*\(\s*[`"']([^`"']+)[`"']/g);

      if (stepMatches) {
        for (const match of stepMatches) {
          const stepTextMatch = match.match(/[`"']([^`"']+)[`"']/);
          if (stepTextMatch && stepTextMatch[1]) {
            this.existingSteps.add(this.normalizeStepText(stepTextMatch[1]));
          }
        }
      }
    }

    console.log(`📖 Loaded ${this.existingSteps.size} existing step definition(s)`);
  }

  // Process multiple feature files
  private async processFeatureFiles(featureFiles: string[]): Promise<void> {
    const allSteps: StepInfo[] = [];

    // Extract steps from all feature files
    for (const featureFile of featureFiles) {
      const content = fs.readFileSync(featureFile, "utf-8");
      const featureName = this.extractFeatureName(featureFile);
      const steps = this.extractStepsFromFeature(content, featureName);
      allSteps.push(...steps);
    }

    // Remove duplicates and filter out existing steps
    const uniqueSteps = this.removeDuplicateSteps(allSteps);
    const newSteps = uniqueSteps.filter(step =>
      !this.existingSteps.has(this.normalizeStepText(step.text))
    );

    if (newSteps.length === 0) {
      console.log("✅ No new steps to generate");
      return;
    }

    console.log(`📝 Found ${newSteps.length} new step(s) to generate`);

    // Group steps by feature and generate files
    const groupedSteps = this.groupStepsByFeature(newSteps);
    await this.generateAllStepFiles(groupedSteps);

    console.log("✅ Step definition scaffolding completed!");
  }

  // Extract feature name from file path
  private extractFeatureName(featureFile: string): string {
    const baseName = path.basename(featureFile, ".feature");
    return baseName.charAt(0).toUpperCase() + baseName.slice(1);
  }

  // Extract steps from a feature file content
  private extractStepsFromFeature(content: string, featureName: string): StepInfo[] {
    const steps: StepInfo[] = [];
    const lines = content.split("\n");

    let currentScenario = "";
    let isBackground = false;
    let isScenarioOutline = false;
    let inExamples = false;

    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();

      // Track current context
      if (trimmed.startsWith("Background:")) {
        isBackground = true;
        isScenarioOutline = false;
        currentScenario = "Background";
        continue;
      }

      if (trimmed.startsWith("Scenario:")) {
        isBackground = false;
        isScenarioOutline = false;
        inExamples = false;
        currentScenario = trimmed.replace("Scenario:", "").trim();
        continue;
      }

      if (trimmed.startsWith("Scenario Outline:")) {
        isBackground = false;
        isScenarioOutline = true;
        inExamples = false;
        currentScenario = trimmed.replace("Scenario Outline:", "").trim();
        continue;
      }

      if (trimmed.startsWith("Examples:")) {
        inExamples = true;
        continue;
      }

      // Skip example table rows
      if (inExamples && (trimmed.startsWith("|") || trimmed === "")) {
        continue;
      }

      // Reset examples flag after table
      if (inExamples && !trimmed.startsWith("|") && trimmed !== "") {
        inExamples = false;
      }

      // Extract steps
      const stepMatch = trimmed.match(/^(Given|When|Then|And|But)\s+(.+)$/);

      if (stepMatch && !inExamples) {
        const keyword = stepMatch[1];
        const text = stepMatch[2];
        const normalizedKeyword = this.normalizeKeyword(keyword);

        // Handle Scenario Outline parameters
        const processedText = isScenarioOutline ? this.processOutlineParameters(text) : text;

        const stepInfo: StepInfo = {
          keyword: normalizedKeyword,
          text: processedText,
          regex: this.generateRegexPattern(processedText),
          paramNames: this.extractParameterNames(processedText, isScenarioOutline),
          feature: featureName,
          context: this.getStepContext(isBackground, isScenarioOutline, currentScenario)
        };

        steps.push(stepInfo);
      }
    }

    return steps;
  }

  // Process Scenario Outline parameters <parameter>
  private processOutlineParameters(stepText: string): string {
    // Convert <parameter> to {string} for step definitions
    return stepText.replace(/<([^>]+)>/g, '{string}');
  }

  // Get step context information
  private getStepContext(isBackground: boolean, isScenarioOutline: boolean, scenarioName: string): StepContext {
    return {
      isBackground,
      isScenarioOutline,
      scenarioName: scenarioName || "Unknown"
    };
  }

  // Normalize step keywords (And/But to Given)
  private normalizeKeyword(keyword: string): string {
    if (keyword === "And" || keyword === "But") {
      return "Given";
    }
    return keyword;
  }

  // Generate regex pattern for step matching
  private generateRegexPattern(stepText: string): string {
    let pattern = stepText;

    // Replace quoted strings
    pattern = pattern.replace(/"[^"]*"/g, '"([^"]*)"');

    // Replace numbers
    pattern = pattern.replace(/\b\d+\b/g, '(\\d+)');

    // Escape special regex characters
    pattern = pattern.replace(/[.+?^${}|[\]\\]/g, '\\$&');

    return `^${pattern}$`;
  }

  // Extract parameter names from step text
  private extractParameterNames(stepText: string, isScenarioOutline: boolean = false): string[] {
    const params: string[] = [];

    // Handle Scenario Outline parameters <param>
    if (isScenarioOutline) {
      const outlineParams = stepText.match(/<([^>]+)>/g);
      if (outlineParams) {
        for (let i = 0; i < outlineParams.length; i++) {
          const paramName = outlineParams[i].replace(/[<>]/g, '');
          // Convert camelCase or snake_case to proper parameter name
          const cleanParamName = this.cleanParameterName(paramName);
          params.push(`${cleanParamName}: string`);
        }
      }
    }

    // Handle quoted strings with better names
    const quotedMatches = stepText.match(/"[^"]*"/g);
    if (quotedMatches) {
      for (let i = 0; i < quotedMatches.length; i++) {
        const value = quotedMatches[i].replace(/"/g, '').toLowerCase();
        let paramName = 'text';

        if (value.includes('admin') || value.includes('user') || value.includes('manager')) {
          paramName = 'userRole';
        } else if (value.includes('center') || value.includes('system') || value.includes('app')) {
          paramName = 'appName';
        } else if (value.includes('policy') || value.includes('umbrella') || value.includes('auto')) {
          paramName = 'policyType';
        } else if (value.includes('personal') || value.includes('business')) {
          paramName = 'businessLine';
        } else {
          paramName = `text${params.length + i + 1}`;
        }

        params.push(`${paramName}: string`);
      }
    }

    // Count numbers
    const numberMatches = stepText.match(/\b\d+\b/g);
    if (numberMatches) {
      for (let i = 0; i < numberMatches.length; i++) {
        params.push(`number${params.length + i + 1}: string`);
      }
    }

    return params;
  }

  // Clean parameter names from Scenario Outline
  private cleanParameterName(paramName: string): string {
    return paramName
      .replace(/([A-Z])/g, '_$1') // camelCase to snake_case
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_') // remove special chars
      .replace(/_{2,}/g, '_') // remove multiple underscores
      .replace(/^_|_$/g, ''); // remove leading/trailing underscores
  }

  // Normalize step text for comparison
  private normalizeStepText(text: string): string {
    return text
      .replace(/"[^"]*"/g, '""')
      .replace(/\b\d+\b/g, "N")
      .toLowerCase()
      .trim();
  }

  // Remove duplicate steps
  private removeDuplicateSteps(steps: StepInfo[]): StepInfo[] {
    const seen = new Set<string>();
    return steps.filter(step => {
      const normalized = this.normalizeStepText(step.text);
      if (seen.has(normalized)) {
        return false;
      }
      seen.add(normalized);
      return true;
    });
  }

  // Group steps by feature name
  private groupStepsByFeature(steps: StepInfo[]): Record<string, StepInfo[]> {
    const grouped: Record<string, StepInfo[]> = {};

    for (const step of steps) {
      if (!grouped[step.feature]) {
        grouped[step.feature] = [];
      }
      grouped[step.feature].push(step);
    }

    return grouped;
  }

  // Generate all step definition files
  private async generateAllStepFiles(groupedSteps: Record<string, StepInfo[]>): Promise<void> {
    for (const [featureName, steps] of Object.entries(groupedSteps)) {
      if (steps.length === 0) continue;

      const fileName = `${featureName.toLowerCase()}.steps.ts`;
      const filePath = path.join(this.stepsDir, fileName);

      // Ask for confirmation
      const shouldGenerate = await this.askForConfirmation(fileName, steps.length);
      if (!shouldGenerate) continue;

      // Generate content
      const content = this.generateStepFileContent(featureName, steps);

      // Write or update file
      if (fs.existsSync(filePath)) {
        const existingContent = fs.readFileSync(filePath, "utf-8");
        const mergedContent = this.mergeWithExistingContent(existingContent, content);
        fs.writeFileSync(filePath, mergedContent, "utf-8");
        console.log(`📝 Updated ${fileName} with ${steps.length} new step(s)`);
      } else {
        fs.writeFileSync(filePath, content, "utf-8");
        console.log(`🆕 Created ${fileName} with ${steps.length} step(s)`);
      }
    }
  }

  // Ask user for confirmation before generating
  private async askForConfirmation(fileName: string, stepCount: number): Promise<boolean> {
    const answers = await inquirer.prompt([
      {
        type: "confirm",
        name: "shouldGenerate",
        message: `Generate ${stepCount} step(s) for ${fileName}?`,
        default: true
      }
    ]);

    return answers.shouldGenerate;
  }

  // Generate step file content with improved formatting
  private generateStepFileContent(featureName: string, steps: StepInfo[]): string {
    const imports = `/**
 * FeatureForge AI - ${featureName} Steps
 * Copyright (c) 2024–2025 David Tran
 * Licensed under the Business Source License 1.1
 * SPDX-License-Identifier: BSL-1.1
 */

import { Given, When, Then } from '@cucumber/cucumber';
import type { CustomWorld } from '../support/world.ts';
import { expect } from '@playwright/test';

`;

    // Group steps by keyword for better organization
    const givenSteps = steps.filter(s => s.keyword === 'Given');
    const whenSteps = steps.filter(s => s.keyword === 'When');
    const thenSteps = steps.filter(s => s.keyword === 'Then');

    const sections = [];

    if (givenSteps.length > 0) {
      sections.push(`// ----------------------
// Given Steps (Setup/Preconditions)
// ----------------------

${this.generateStepDefinitions(givenSteps)}`);
    }

    if (whenSteps.length > 0) {
      sections.push(`// ----------------------
// When Steps (Actions)
// ----------------------

${this.generateStepDefinitions(whenSteps)}`);
    }

    if (thenSteps.length > 0) {
      sections.push(`// ----------------------
// Then Steps (Assertions)
// ----------------------

${this.generateStepDefinitions(thenSteps)}`);
    }

    return `${imports}${sections.join('\n\n')}
`;
  }

  private generateStepDefinitions(steps: StepInfo[]): string {
    return steps.map(step => {
      const cleanStepText = this.cleanStepText(step.text);
      const paramList = step.paramNames.join(", ");
      const comment = this.generateStepComment(step);

      return `${step.keyword}('${cleanStepText}', async function (this: CustomWorld${paramList ? ", " + paramList : ""}) {
  ${comment}

  throw new Error('Step not implemented yet');
});`;
    }).join("\n\n");
  }

  private cleanStepText(stepText: string): string {
    return stepText
      .replace(/"[^"]*"/g, '{string}') // Replace quoted strings
      .replace(/<[^>]+>/g, '{string}'); // Replace outline parameters
  }

  private generateStepComment(step: StepInfo): string {
    const lowerText = step.text.toLowerCase();
    let comment = '';

    // Add context information
    if (step.context?.isBackground) {
      comment += '// Background step - runs before each scenario\n  ';
    }
    if (step.context?.isScenarioOutline) {
      comment += '// Scenario Outline step - parameterized for multiple examples\n  ';
    }

    // Add step-specific guidance
    if (step.keyword === 'Given') {
      if (lowerText.includes('logged') || lowerText.includes('login')) {
        comment += '// TODO: Handle login/authentication flow';
      } else if (lowerText.includes('account') || lowerText.includes('customer')) {
        comment += '// TODO: Set up customer account state';
      } else if (lowerText.includes('policy') || lowerText.includes('data')) {
        comment += '// TODO: Set up policy/data prerequisites';
      } else {
        comment += '// TODO: Set up test preconditions';
      }
    } else if (step.keyword === 'When') {
      if (lowerText.includes('starts') || lowerText.includes('navigate')) {
        comment += '// TODO: Navigate to appropriate page/section';
      } else if (lowerText.includes('enters') || lowerText.includes('fill')) {
        comment += '// TODO: Fill in form fields';
      } else if (lowerText.includes('click') || lowerText.includes('select')) {
        comment += '// TODO: Perform UI interaction';
      } else {
        comment += '// TODO: Perform user action';
      }
    } else if (step.keyword === 'Then') {
      if (lowerText.includes('should') || lowerText.includes('appear')) {
        comment += '// TODO: Assert expected outcome\n  // Example: await expect(this.page.locator(...)).toBeVisible();';
      } else {
        comment += '// TODO: Verify test results';
      }
    } else {
      comment += '// TODO: Implement step logic';
    }

    return comment;
  }

  // Merge new content with existing file
  private mergeWithExistingContent(existingContent: string, newContent: string): string {
    const newSteps = newContent.split("\n\n").slice(2); // Skip imports and header
    const stepsToAdd = newSteps.filter(step => {
      const firstLine = step.split("\n")[0];
      return !existingContent.includes(firstLine);
    });

    if (stepsToAdd.length === 0) {
      return existingContent;
    }

    return existingContent + "\n\n" + stepsToAdd.join("\n\n");
  }
}

// CLI execution
async function main(): Promise<void> {
  console.log("🚀 Starting Step Definition Scaffolder...");

  try {
    const answers = await inquirer.prompt([
      {
        type: "input",
        name: "featuresDir",
        message: "Features directory:",
        default: "src/features"
      },
      {
        type: "input",
        name: "stepsDir",
        message: "Steps directory:",
        default: "src/steps"
      },
      {
        type: "list",
        name: "scope",
        message: "What would you like to scaffold?",
        choices: [
          { name: "All feature files", value: "all" },
          { name: "Specific feature file", value: "specific" },
          { name: "Choose from available files", value: "choose" }
        ]
      }
    ]);

    const scaffolder = new StepScaffolder(answers.featuresDir, answers.stepsDir);

    if (answers.scope === "all") {
      await scaffolder.scaffold();
    } else if (answers.scope === "specific") {
      const fileAnswer = await inquirer.prompt([
        {
          type: "input",
          name: "fileName",
          message: "Enter feature file path (relative to features dir):",
          validate: (input: any) => {
            if (!input || !input.trim()) return "Please enter a file path";
            if (!input.endsWith('.feature')) return "File must end with .feature";
            return true;
          }
        }
      ]);
      await scaffolder.scaffoldSpecificFile(fileAnswer.fileName);
    } else if (answers.scope === "choose") {
      await scaffolder.scaffoldFromMenu();
    }
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

// Export for programmatic use
export { StepScaffolder };

// Always run main when this file is executed directly
main().catch(console.error);
