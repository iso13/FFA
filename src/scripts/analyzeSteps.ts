// src/scripts/analyzeSteps.ts
/**
 * FeatureForge AI - LOCAL Step Analysis Script
 * Copyright (c) 2024–2025 David Tran
 * Licensed under the Business Source License 1.1
 * See LICENSE.txt for full terms
 * Change Date: January 1, 2029 (license converts to MIT)
 * Contact: davidtran@featuregen.ai
 *
 * This script performs LOCAL file analysis only.
 * No external API calls or AI services are used.
 */

// SPDX-License-Identifier: BSL-1.1

import inquirer from "inquirer";
import { StepAnalyzer, analyzeSteps } from "../utils/stepAnalyzer.ts";

async function main() {
  console.log("🔍 Local Step Definition Analysis");
  console.log("═".repeat(40));
  console.log("📝 This tool analyzes your local files only - no external calls");
  console.log("");

  const { featuresDir, stepsDir, detailed } = await inquirer.prompt([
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
      type: "confirm",
      name: "detailed",
      message: "Show detailed analysis?",
      default: true
    }
  ]);

  try {
    if (detailed) {
      const analyzer = new StepAnalyzer(featuresDir, stepsDir);
      const result = await analyzer.analyze();
      analyzer.printReport(result);

      // Additional detailed info
      console.log("\n🔧 Detailed Breakdown:");
      console.log(`  • Feature files found: ${await analyzer.countFeatureFiles()}`);
      console.log(`  • Step definition files found: ${await analyzer.countStepFiles()}`);

      if (result.coverage < 100) {
        console.log(`\n💡 Suggestion: Run 'npm run scaffold:steps' to generate missing step definitions`);
      }
    } else {
      await analyzeSteps(featuresDir, stepsDir);
    }
  } catch (error) {
    console.error("❌ Analysis failed:", error);
    process.exit(1);
  }
}

// Always run main when this file is executed directly
main().catch(console.error);
