/**
 * FeatureForge AI — DOM Generator Runner
 * Runs the DOM analysis and writes grouped .feature files
 */

import path from "path";
import { fileURLToPath } from "url";
import inquirer from "inquirer";
import dotenv from "dotenv";
import { DOMGenerator } from "../utils/dom-generator/index.js";

// Polyfill __dirname for ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const FEATURES_DIR = path.resolve(__dirname, "../../src/features");

async function run() {
  const generator = new DOMGenerator();

  try {
    // Prompt user for inputs
    const { url, featureName, requiresLogin } = await inquirer.prompt([
      {
        type: "input",
        name: "url",
        message: "Enter the full URL of the page to scan:",
        validate: (input: string) =>
          input.startsWith("http") ? true : "Please enter a valid URL.",
      },
      {
        type: "input",
        name: "featureName",
        message: "Enter the Feature title (or press Enter for auto-generation):",
      },
      {
        type: "confirm",
        name: "requiresLogin",
        message: "Does this page require login?",
        default: true,
      },
    ]);

    console.log("🚀 Starting DOM analysis...");

    const elements = await generator.analyzePage(url);

    if (!elements || elements.length === 0) {
      console.error("❌ No elements found on page.");
      return;
    }

    console.log(`🔍 Found ${elements.length} interactive elements`);

    // Generate grouped features
    generator.generateFeatures(elements, FEATURES_DIR);

    console.log("✅ Features generated successfully");
  } catch (err) {
    console.error("❌ Error during DOM generation:", err);
  } finally {
    await generator.cleanup();
  }
}

run();
