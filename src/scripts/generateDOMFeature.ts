// src/scripts/generateDOMFeature.ts
/**
 * FeatureForge AI - Enhanced DOM Feature Generator
 * Copyright (c) 2024–2025 David Tran
 * Licensed under the Business Source License 1.1
 * See LICENSE.txt for full terms
 * Change Date: January 1, 2029 (license converts to MIT)
 * Contact: davidtran@featuregen.ai
 */

// SPDX-License-Identifier: BSL-1.1

import { DOMGenerator } from "../utils/dom-generator/index.js";
import { enforceDeclarativeSteps } from "../utils/enforceDeclarative.ts";
import { join, relative } from "path";
import inquirer from "inquirer";
import dotenv from "dotenv";
import fs from "fs";
import { glob } from "glob";

dotenv.config();

interface FeatureLocation {
  path: string;
  relativePath: string;
  name: string;
}

class EnhancedDOMFeatureGenerator {
  private featuresDir: string;
  private generator: DOMGenerator;

  constructor(featuresDir: string = "src/features") {
    this.featuresDir = join(process.cwd(), featuresDir);
    this.generator = new DOMGenerator();
  }

  async run(): Promise<void> {
    try {
      const { mode } = await this.selectMode();

      switch (mode) {
        case "single":
          await this.generateSingleFeature();
          break;
        case "organize":
          await this.organizeExistingFeatures();
          break;
        case "bulk":
          await this.generateBulkFeatures();
          break;
      }
    } catch (error) {
      console.error("Failed to generate DOM-based features:", error);
    } finally {
      await this.generator.cleanup();
    }
  }

  private async selectMode() {
    return inquirer.prompt([
      {
        type: "list",
        name: "mode",
        message: "What would you like to do?",
        choices: [
          { name: "Generate feature from URL", value: "single" },
          { name: "Organize existing features into subfolders", value: "organize" },
          { name: "Generate multiple features (bulk mode)", value: "bulk" }
        ]
      }
    ]);
  }

  private async generateSingleFeature(): Promise<void> {
    const { url } = await inquirer.prompt([
      {
        type: "input",
        name: "url",
        message: "Enter the page URL to analyze:",
        validate: (input: any) =>
          input && input.startsWith("http") ? true : "Please enter a valid URL.",
      }
    ]);

    const { location } = await inquirer.prompt([
      {
        type: "list",
        name: "location",
        message: "Where should the feature be saved?",
        choices: await this.getLocationChoices(),
      }
    ]);

    let outputDir = this.resolveOutputDirectory(location);

    // Handle new subfolder creation
    if (location === "new") {
      const { newFolderName } = await inquirer.prompt([
        {
          type: "input",
          name: "newFolderName",
          message: "Enter new subfolder name:",
          validate: (input: any) => {
            if (!input || !input.trim()) return "Please enter a folder name";
            return true;
          }
        }
      ]);

      outputDir = join(this.featuresDir, newFolderName.trim());

      // Create the directory
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
        console.log(`Created new subfolder: ${newFolderName}`);
      }
    }

    console.log(`Starting DOM analysis for: ${url}`);
    const analysis = await this.generator.analyzePage(url);

    if (!analysis || analysis.length === 0) {
      console.error("No elements found.");
      return;
    }

    // Generate grouped features
    this.generator.generateFeatures(analysis, outputDir);

    // Apply declarative step normalization
    await this.normalizeFeatures(outputDir);

    console.log("Features generated and normalized successfully.");
  }

  private async generateBulkFeatures(): Promise<void> {
    const urlAnswer = await inquirer.prompt([
      {
        type: "input",
        name: "urls",
        message: "Enter URLs separated by commas:",
        validate: (input: any) => {
          if (!input || !input.trim()) return "Please enter at least one URL";
          const urls = input.split(",").map((url: string) => url.trim());
          const invalid = urls.filter((url: string) => !url.startsWith("http"));
          return invalid.length === 0 ? true : `Invalid URLs: ${invalid.join(", ")}`;
        }
      }
    ]);

    const locationAnswer = await inquirer.prompt([
      {
        type: "list",
        name: "baseLocation",
        message: "Base location for generated features:",
        choices: await this.getLocationChoices(),
      }
    ]);

    const urls = urlAnswer.urls.split(",").map((url: string) => url.trim());

    for (const url of urls) {
      try {
        console.log(`Analyzing: ${url}`);
        const analysis = await this.generator.analyzePage(url);

        if (analysis && analysis.length > 0) {
          const outputDir = this.resolveOutputDirectory(locationAnswer.baseLocation);
          this.generator.generateFeatures(analysis, outputDir);
          await this.normalizeFeatures(outputDir);
        }
      } catch (error) {
        console.error(`Failed to analyze ${url}:`, error);
      }
    }

    console.log("Bulk feature generation completed.");
  }

  private async organizeExistingFeatures(): Promise<void> {
    const featureFiles = await this.findExistingFeatures();

    if (featureFiles.length === 0) {
      console.log("No feature files found to organize.");
      return;
    }

    const { organizationMode, targetStructure } = await inquirer.prompt([
      {
        type: "list",
        name: "organizationMode",
        message: "How would you like to organize features?",
        choices: [
          { name: "By domain (policy, claim, account, billing)", value: "domain" },
          { name: "By test type (smoke, regression, integration)", value: "testtype" },
          { name: "Custom folder structure", value: "custom" }
        ]
      },
      {
        type: "input",
        name: "targetStructure",
        message: "Enter folder names separated by commas:",
        when: (answers) => answers.organizationMode === "custom",
        filter: (input: string) => input.split(",").map(f => f.trim())
      }
    ]);

    await this.reorganizeFeatures(featureFiles, organizationMode, targetStructure);
  }

  private async getLocationChoices(): Promise<Array<{name: string, value: string}>> {
    const choices = [
      { name: "Root features directory", value: "root" },
      { name: "Create new subfolder", value: "new" }
    ];

    // Add existing subdirectories
    const existingDirs = await this.getExistingSubdirectories();
    existingDirs.forEach(dir => {
      choices.push({
        name: `Existing: ${dir.relativePath}`,
        value: dir.path
      });
    });

    return choices;
  }

  private async getExistingSubdirectories(): Promise<FeatureLocation[]> {
    const pattern = join(this.featuresDir, "*/");

    try {
      const allPaths = await glob(pattern);
      const directories = allPaths.filter(dir => {
        try {
          const stats = fs.statSync(dir);
          return stats.isDirectory() && dir !== this.featuresDir;
        } catch {
          return false;
        }
      });

      return directories.map(dir => ({
        path: dir,
        relativePath: relative(this.featuresDir, dir),
        name: relative(this.featuresDir, dir)
      }));
    } catch (error) {
      console.warn("Could not scan for existing directories:", error);
      return [];
    }
  }

  private resolveOutputDirectory(location: string): string {
    if (location === "root") {
      return this.featuresDir;
    }

    if (location === "new") {
      // This would be handled by additional prompts
      return this.featuresDir;
    }

    return location; // Existing directory path
  }

  private async findExistingFeatures(): Promise<string[]> {
    const pattern = join(this.featuresDir, "**/*.feature");
    return glob(pattern);
  }

  private async reorganizeFeatures(
    featureFiles: string[],
    mode: string,
    customFolders?: string[]
  ): Promise<void> {
    const folderMap = this.createFolderMap(mode, customFolders);

    for (const featureFile of featureFiles) {
      const content = fs.readFileSync(featureFile, "utf-8");
      const targetFolder = this.determineTargetFolder(content, folderMap, mode);

      if (targetFolder) {
        const targetDir = join(this.featuresDir, targetFolder);
        const fileName = relative(this.featuresDir, featureFile).split("/").pop()!;
        const targetPath = join(targetDir, fileName);

        // Create directory if it doesn't exist
        if (!fs.existsSync(targetDir)) {
          fs.mkdirSync(targetDir, { recursive: true });
        }

        // Move file if not already in correct location
        if (featureFile !== targetPath) {
          fs.renameSync(featureFile, targetPath);
          console.log(`Moved: ${relative(process.cwd(), featureFile)} → ${relative(process.cwd(), targetPath)}`);
        }
      }
    }
  }

  private createFolderMap(mode: string, customFolders?: string[]): Record<string, string[]> {
    switch (mode) {
      case "domain":
        return {
          "policy": ["policy", "submission", "quote", "underwriting"],
          "claim": ["claim", "fnol", "loss", "adjuster"],
          "account": ["account", "customer", "producer"],
          "billing": ["billing", "payment", "invoice"],
          "admin": ["admin", "system", "configuration"]
        };

      case "testtype":
        return {
          "smoke": ["login", "basic", "critical"],
          "regression": ["full", "comprehensive", "detailed"],
          "integration": ["end-to-end", "workflow", "process"]
        };

      case "custom":
        const map: Record<string, string[]> = {};
        customFolders?.forEach(folder => {
          map[folder] = [folder.toLowerCase()];
        });
        return map;

      default:
        return {};
    }
  }

  private determineTargetFolder(
    content: string,
    folderMap: Record<string, string[]>,
    mode: string
  ): string | null {
    const lowerContent = content.toLowerCase();

    for (const [folder, keywords] of Object.entries(folderMap)) {
      if (keywords.some(keyword => lowerContent.includes(keyword))) {
        return folder;
      }
    }

    return null; // Keep in root if no match
  }

  private async normalizeFeatures(outputDir: string): Promise<void> {
    const files = fs.readdirSync(outputDir).filter(f => f.endsWith(".feature"));

    for (const file of files) {
      const fullPath = join(outputDir, file);
      const content = fs.readFileSync(fullPath, "utf8");
      const normalized = enforceDeclarativeSteps(content);
      fs.writeFileSync(fullPath, normalized, "utf8");
    }
  }
}

async function main() {
  const generator = new EnhancedDOMFeatureGenerator();
  await generator.run();
}

// Always run main when this file is executed directly
main().catch(console.error);

export { EnhancedDOMFeatureGenerator };
