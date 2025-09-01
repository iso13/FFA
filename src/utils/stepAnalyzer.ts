// src/utils/stepAnalyzer.ts
/**
 * FeatureForge AI - LOCAL Step Analysis Utility
 * Copyright (c) 2024–2025 David Tran
 * Licensed under the Business Source License 1.1
 * See LICENSE.txt for full terms
 * Change Date: January 1, 2029 (license converts to MIT)
 * Contact: davidtran@featuregen.ai
 *
 * This utility performs LOCAL file parsing and analysis only.
 * No external API calls, AI services, or network requests are made.
 */

// SPDX-License-Identifier: BSL-1.1

import fs from "fs";
import path from "path";
import { glob } from "glob";

interface StepDefinition {
  keyword: string;
  pattern: string;
  file: string;
  line: number;
  implemented: boolean;
}

interface FeatureStep {
  keyword: string;
  text: string;
  file: string;
  line: number;
  feature: string;
  scenario: string;
  context?: {
    isBackground: boolean;
    isScenarioOutline: boolean;
    scenarioName: string;
  };
}

interface AnalysisResult {
  totalStepDefinitions: number;
  totalFeatureSteps: number;
  implementedSteps: number;
  unimplementedSteps: number;
  missingStepDefinitions: FeatureStep[];
  unusedStepDefinitions: StepDefinition[];
  coverage: number;
}

export class StepAnalyzer {
  private featuresDir: string;
  private stepsDir: string;

  constructor(
    featuresDir: string = "src/features",
    stepsDir: string = "src/steps"
  ) {
    this.featuresDir = path.resolve(featuresDir);
    this.stepsDir = path.resolve(stepsDir);
  }

  async analyze(): Promise<AnalysisResult> {
    console.log("🔍 Analyzing step definitions and feature files...");

    const stepDefinitions = await this.extractStepDefinitions();
    const featureSteps = await this.extractFeatureSteps();

    const missingSteps = this.findMissingStepDefinitions(featureSteps, stepDefinitions);
    const unusedSteps = this.findUnusedStepDefinitions(stepDefinitions, featureSteps);
    const implementedCount = stepDefinitions.filter(s => s.implemented).length;

    const coverage = featureSteps.length > 0
      ? ((featureSteps.length - missingSteps.length) / featureSteps.length) * 100
      : 100;

    return {
      totalStepDefinitions: stepDefinitions.length,
      totalFeatureSteps: featureSteps.length,
      implementedSteps: implementedCount,
      unimplementedSteps: stepDefinitions.length - implementedCount,
      missingStepDefinitions: missingSteps,
      unusedStepDefinitions: unusedSteps,
      coverage: Math.round(coverage * 100) / 100
    };
  }

  private async extractStepDefinitions(): Promise<StepDefinition[]> {
    const stepFiles = await glob(path.join(this.stepsDir, "**/*.ts"));
    const definitions: StepDefinition[] = [];

    for (const stepFile of stepFiles) {
      const content = fs.readFileSync(stepFile, "utf-8");
      const lines = content.split("\n");

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        const stepMatch = line.match(/^(Given|When|Then)\s*\(\s*[`"']([^`"']+)[`"']/);

        if (stepMatch) {
          const [, keyword, pattern] = stepMatch;

          // Check if step is implemented (look for throw new Error or TODO)
          const implemented = !this.isStepUnimplemented(content, i);

          definitions.push({
            keyword,
            pattern,
            file: path.relative(process.cwd(), stepFile),
            line: i + 1,
            implemented
          });
        }
      }
    }

    return definitions;
  }

  private isStepUnimplemented(content: string, startLine: number): boolean {
    const lines = content.split("\n");
    let braceCount = 0;
    let inFunction = false;

    for (let i = startLine; i < lines.length; i++) {
      const line = lines[i];

      if (line.includes("{")) {
        braceCount += (line.match(/\{/g) || []).length;
        inFunction = true;
      }

      if (line.includes("}")) {
        braceCount -= (line.match(/\}/g) || []).length;
        if (braceCount === 0 && inFunction) {
          break;
        }
      }

      if (inFunction) {
        if (line.includes("throw new Error") &&
            (line.includes("not implemented") || line.includes("Step not implemented"))) {
          return true;
        }

        if (line.includes("// TODO:") || line.includes("TODO: Implement")) {
          return true;
        }
      }
    }

    return false;
  }

  private async extractFeatureSteps(): Promise<FeatureStep[]> {
    const featureFiles = await glob(path.join(this.featuresDir, "**/*.feature"));
    const steps: FeatureStep[] = [];

    for (const featureFile of featureFiles) {
      const content = fs.readFileSync(featureFile, "utf-8");
      const lines = content.split("\n");

      let currentFeature = "";
      let currentScenario = "";
      let isBackground = false;
      let isScenarioOutline = false;
      let inExamples = false;

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();

        // Extract feature name
        const featureMatch = line.match(/^Feature:\s*(.+)$/);
        if (featureMatch) {
          currentFeature = featureMatch[1];
          continue;
        }

        // Track current context
        if (line.startsWith("Background:")) {
          isBackground = true;
          isScenarioOutline = false;
          inExamples = false;
          currentScenario = "Background";
          continue;
        }

        if (line.startsWith("Scenario:")) {
          isBackground = false;
          isScenarioOutline = false;
          inExamples = false;
          const scenarioMatch = line.match(/^Scenario:\s*(.+)$/);
          currentScenario = scenarioMatch ? scenarioMatch[1] : "Unknown Scenario";
          continue;
        }

        if (line.startsWith("Scenario Outline:")) {
          isBackground = false;
          isScenarioOutline = true;
          inExamples = false;
          const outlineMatch = line.match(/^Scenario Outline:\s*(.+)$/);
          currentScenario = outlineMatch ? outlineMatch[1] : "Unknown Scenario Outline";
          continue;
        }

        if (line.startsWith("Examples:")) {
          inExamples = true;
          continue;
        }

        // Skip example table rows
        if (inExamples && (line.startsWith("|") || line === "")) {
          continue;
        }

        // Reset examples flag after table
        if (inExamples && !line.startsWith("|") && line !== "") {
          inExamples = false;
        }

        // Extract steps (skip if in examples section)
        const stepMatch = line.match(/^(Given|When|Then|And|But)\s+(.+)$/);
        if (stepMatch && !inExamples) {
          const [, keyword, text] = stepMatch;

          // Process Scenario Outline parameters
          const processedText = isScenarioOutline ? this.processOutlineParameters(text) : text;

          steps.push({
            keyword: this.classifyStepByContent(processedText, keyword),
            text: processedText,
            file: path.relative(process.cwd(), featureFile),
            line: i + 1,
            feature: currentFeature,
            scenario: currentScenario,
            context: {
              isBackground,
              isScenarioOutline,
              scenarioName: currentScenario
            }
          });
        }
      }
    }

    return steps;
  }

  // Process Scenario Outline parameters <parameter>
  private processOutlineParameters(stepText: string): string {
    return stepText.replace(/<([^>]+)>/g, '{string}');
  }

  private normalizeKeyword(keyword: string): string {
    // This is a simplified normalization - you might want to make this smarter
    // by tracking context or using the previous step's keyword
    if (keyword === "And" || keyword === "But") {
      return "Given"; // Default assumption
    }
    return keyword;
  }

  // Enhanced step classification matching the scaffolder
  private classifyStepByContent(stepText: string, originalKeyword: string): string {
    if (originalKeyword !== "And" && originalKeyword !== "But") {
      return originalKeyword;
    }

    const lowerText = stepText.toLowerCase();

    // System actions/outcomes (Then)
    if (lowerText.includes('routes to') ||
        lowerText.includes('displays') ||
        lowerText.includes('flags for') ||
        lowerText.includes('escalated to') ||
        lowerText.includes('created as') ||
        lowerText.includes('created with')) {
      return "Then";
    }

    // User/system actions (When)
    if (lowerText.includes('creates a') ||
        lowerText.includes('attempt to') ||
        lowerText.includes('triggers') ||
        lowerText.includes('performs') ||
        lowerText.includes('initiates')) {
      return "When";
    }

    // State/setup conditions (Given)
    if (lowerText.includes('policy is found') ||
        lowerText.includes('coverage') ||
        lowerText.includes('logged in') ||
        lowerText.includes('valid policy') ||
        lowerText.includes('amount exceeds') ||
        lowerText.includes('no policy is found')) {
      return "Given";
    }

    // Default to Given for ambiguous cases
    return "Given";
  }

  private findMissingStepDefinitions(
    featureSteps: FeatureStep[],
    stepDefinitions: StepDefinition[]
  ): FeatureStep[] {
    const missing: FeatureStep[] = [];

    for (const featureStep of featureSteps) {
      const hasMatchingDefinition = stepDefinitions.some(stepDef =>
        this.stepMatches(featureStep, stepDef)
      );

      if (!hasMatchingDefinition) {
        missing.push(featureStep);
      }
    }

    return missing;
  }

  private findUnusedStepDefinitions(
    stepDefinitions: StepDefinition[],
    featureSteps: FeatureStep[]
  ): StepDefinition[] {
    const unused: StepDefinition[] = [];

    for (const stepDef of stepDefinitions) {
      const isUsed = featureSteps.some(featureStep =>
        this.stepMatches(featureStep, stepDef)
      );

      if (!isUsed) {
        unused.push(stepDef);
      }
    }

    return unused;
  }

  private stepMatches(featureStep: FeatureStep, stepDefinition: StepDefinition): boolean {
    if (featureStep.keyword !== stepDefinition.keyword) {
      return false;
    }

    try {
      const regex = new RegExp(stepDefinition.pattern);
      return regex.test(featureStep.text);
    } catch (error) {
      // If regex is invalid, fall back to exact match
      return featureStep.text === stepDefinition.pattern;
    }
  }

  async countFeatureFiles(): Promise<number> {
    const featureFiles = await glob(path.join(this.featuresDir, "**/*.feature"));
    return featureFiles.length;
  }

  async countStepFiles(): Promise<number> {
    const stepFiles = await glob(path.join(this.stepsDir, "**/*.ts"));
    return stepFiles.length;
  }

  printReport(result: AnalysisResult): void {
    console.log("\n📊 Step Definition Analysis Report");
    console.log("═".repeat(50));

    console.log(`\n📈 Overview:`);
    console.log(`  • Total feature steps: ${result.totalFeatureSteps}`);
    console.log(`  • Total step definitions: ${result.totalStepDefinitions}`);
    console.log(`  • Coverage: ${result.coverage}%`);

    console.log(`\n✅ Implementation Status:`);
    console.log(`  • Implemented: ${result.implementedSteps}`);
    console.log(`  • Unimplemented: ${result.unimplementedSteps}`);

    if (result.missingStepDefinitions.length > 0) {
      console.log(`\n❌ Missing Step Definitions (${result.missingStepDefinitions.length}):`);

      // Group missing steps by context for better readability
      const backgroundSteps = result.missingStepDefinitions.filter(s => s.context?.isBackground);
      const outlineSteps = result.missingStepDefinitions.filter(s => s.context?.isScenarioOutline && !s.context?.isBackground);
      const regularSteps = result.missingStepDefinitions.filter(s => !s.context?.isBackground && !s.context?.isScenarioOutline);

      if (backgroundSteps.length > 0) {
        console.log(`\n  🔷 Background Steps (${backgroundSteps.length}):`);
        backgroundSteps.forEach(step => {
          console.log(`    • ${step.keyword} "${step.text}"`);
          console.log(`      📁 ${step.file}:${step.line}`);
        });
      }

      if (outlineSteps.length > 0) {
        console.log(`\n  🔸 Scenario Outline Steps (${outlineSteps.length}):`);
        outlineSteps.forEach(step => {
          console.log(`    • ${step.keyword} "${step.text}"`);
          console.log(`      📁 ${step.file}:${step.line} (${step.scenario})`);
        });
      }

      if (regularSteps.length > 0) {
        console.log(`\n  🔹 Regular Steps (${regularSteps.length}):`);
        regularSteps.forEach(step => {
          console.log(`    • ${step.keyword} "${step.text}"`);
          console.log(`      📁 ${step.file}:${step.line} (${step.scenario})`);
        });
      }
    }

    if (result.unusedStepDefinitions.length > 0) {
      console.log(`\n⚠️  Unused Step Definitions (${result.unusedStepDefinitions.length}):`);
      result.unusedStepDefinitions.forEach(stepDef => {
        console.log(`  • ${stepDef.keyword} "${stepDef.pattern}"`);
        console.log(`    📁 ${stepDef.file}:${stepDef.line}`);
      });
    }

    if (result.missingStepDefinitions.length === 0 && result.unusedStepDefinitions.length === 0) {
      console.log(`\n🎉 Perfect! All steps are covered and no unused definitions found.`);
    } else {
      console.log(`\n💡 Suggestion: Run 'npm run scaffold:steps' to generate missing step definitions`);
    }
  }
}

// CLI execution helper
export async function analyzeSteps(
  featuresDir: string = "src/features",
  stepsDir: string = "src/steps"
): Promise<void> {
  const analyzer = new StepAnalyzer(featuresDir, stepsDir);
  const result = await analyzer.analyze();
  analyzer.printReport(result);
}
