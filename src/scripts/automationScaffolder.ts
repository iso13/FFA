// src/scripts/automationScaffolder.ts
/**
 * FeatureForge AI
 * Copyright (c) 2024–2025 David Tran
 * Licensed under the Business Source License 1.1
 * See LICENSE.txt for full terms
 * Change Date: January 1, 2029 (license converts to MIT)
 * Contact: davidtran@featuregen.ai
 */

// SPDX-License-Identifier: BSL-1.1

import fs from "fs-extra";
import path from "path";
import { glob } from "glob";
import {
  Parser,
  AstBuilder,
  GherkinClassicTokenMatcher,
} from "@cucumber/gherkin";
import { IdGenerator } from "@cucumber/messages";

const generator = IdGenerator.uuid();
const FEATURES_DIR = path.resolve("src/features");
const STEPS_DIR = path.resolve("src/steps");

/** Map Cucumber "And" to the previous concrete keyword. */
function normalizeKeyword(
  keyword: string,
  previous: "Given" | "When" | "Then",
): "Given" | "When" | "Then" {
  const k = (keyword || "").trim();
  if (k === "And") return previous || "Given";
  if (k === "Given" || k === "When" || k === "Then") return k;
  return "Given";
}

/** Escape single quotes for safe TS string literal usage. */
function escapeForSingleQuotes(s: string): string {
  return s.replace(/'/g, "\\'");
}

/** Escape for building a RegExp literal from step text. */
function escapeForRegex(s: string): string {
  // Escape regex meta chars, but keep angle brackets to replace afterwards.
  return s.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
}

/** Build a matcher literal (string or regex) for a step, handling <placeholders>. */
function buildMatcherLiteral(stepText: string): { literal: string; isRegex: boolean } {
  const hasPlaceholders = /<[^>]+>/.test(stepText);
  if (!hasPlaceholders) {
    return { literal: `'${escapeForSingleQuotes(stepText)}'`, isRegex: false };
  }
  // Convert "<foo> and <bar>" -> "(.+) and (.+)"
  const pattern =
    "^" +
    escapeForRegex(stepText).replace(/<[^>]+>/g, "(.+)") +
    "$";
  return { literal: `/${pattern}/i`, isRegex: true };
}

/** Heuristic, rule-based generator for Playwright+Cucumber implementations (no AI). */
function generateStepImplementationNoAI(
  stepText: string,
  keyword: "Given" | "When" | "Then",
  hasDataTable: boolean,
  hasDocString: boolean,
): string {
  const text = (stepText || "").trim();
  const esc = escapeForSingleQuotes(text);
  const { literal: matcherLiteral } = buildMatcherLiteral(text);

  const prefaceLines: string[] = ["const { page } = this;"];

  const patterns: Array<{
    re: RegExp;
    emit: (m: RegExpMatchArray) => string[];
  }> = [
    // Login role: "I am logged in as an Admin"
    {
      re: /^I am logged in as (?:an? )?(.+)$/i,
      emit: (m) => [
        "// If you have a helper, implement it in CustomWorld; otherwise, navigate & login here.",
        `await (this as any).loginAs?.('${m[1]}') /* fallback below if helper absent */`,
        "  ?? (async () => {",
        "    // TODO: implement login flow for role",
        "    // await page.goto('https://your-app/login');",
        "    // await page.getByLabel('Email').fill('admin@example.com');",
        "    // await page.getByLabel('Password').fill(process.env.TEST_PASSWORD!);",
        "    // await page.getByRole('button', { name: 'Sign in' }).click();",
        "  })();",
      ],
    },
    // Navigate to absolute URL or route
    {
      re: /^(?:I )?(?:navigate|go) to (https?:\/\/\S+|\/\S*)$/i,
      emit: (m) => [`await page.goto('${m[1]}');`],
    },
    // Click a specific button by its name
    {
      re: /^(?:I )?click (?:the )?(.+?) button$/i,
      emit: (m) => [`await page.getByRole('button', { name: '${m[1]}' }).click();`],
    },
    // Click by visible text
    {
      re: /^(?:I )?click (?:"([^"]+)"|'([^']+)'|(.+))$/i,
      emit: (m) => {
        const name = m[1] || m[2] || m[3];
        return [`await page.getByText('${name}').click();`];
      },
    },
    // Fill "Email" with "value"
    {
      re: /^(?:I )?fill (.+?) with (.+)$/i,
      emit: (m) => [`await page.getByLabel('${m[1]}').fill('${m[2]}');`],
    },
    // Enter "value" into "Email"
    {
      re: /^(?:I )?enter (.+?) into (.+)$/i,
      emit: (m) => [`await page.getByLabel('${m[2]}').fill('${m[1]}');`],
    },
    // Expect to see text
    {
      re: /^(?:I )?should see (?:"([^"]+)"|'([^']+)'|(.+))$/i,
      emit: (m) => {
        const name = m[1] || m[2] || m[3];
        return [`await expect(page.getByText('${name}')).toBeVisible();`];
      },
    },
    // Expect NOT to see text
    {
      re: /^(?:I )?should not see (?:"([^"]+)"|'([^']+)'|(.+))$/i,
      emit: (m) => {
        const name = m[1] || m[2] || m[3];
        return [`await expect(page.getByText('${name}')).not.toBeVisible();`];
      },
    },
    // Status/label visibility (generic)
    {
      re: /^.* should (?:be|show) ["“]?(.+?)["”]?(?: status)?$/i,
      emit: (m) => [`await expect(page.getByText('${m[1]}')).toBeVisible();`],
    },
    // Submit form
    {
      re: /^(?:I )?submit the form$/i,
      emit: () => [`await page.getByRole('button', { name: /submit/i }).click();`],
    },
    // Navigate to page by link name
    {
      re: /^(?:I )?navigate to the (.+?) page$/i,
      emit: (m) => [
        "// If this is route-based, consider page.goto('/route') instead.",
        `await page.getByRole('link', { name: '${m[1]}').click();`,
      ],
    },
  ];

  // Try heuristics only for *literal* text (placeholders make matching ambiguous).
  if (!/<[^>]+>/.test(text)) {
    for (const p of patterns) {
      const m = text.match(p.re);
      if (m) {
        const body = [...prefaceLines, ...p.emit(m)];
        return `${keyword}(${matcherLiteral}, async function (this: CustomWorld) {\n  ${body.join(
          "\n  ",
        )}\n});\n`;
      }
    }
  }

  // Generic fallback
  const extraArgs: string[] = [];
  if (hasDataTable) {
    extraArgs.push("table");
    prefaceLines.push("// Access table rows via table.hashes(), table.rows(), etc.");
  }
  if (hasDocString) {
    extraArgs.push("docString");
  }

  // If we used a regex, Cucumber will pass capture groups as additional args
  // but we don't need to name them explicitly; users can add as needed.
  return `${keyword}(${matcherLiteral}, async function (this: CustomWorld${
    extraArgs.length ? ", " + extraArgs.join(", ") : ""
  }) {\n  ${prefaceLines.join("\n  ")}\n  // TODO: Implement step. Step text: '${esc}'\n});\n`;
}

/** Ensure the header (imports + type-only) exists once. */
function baseHeader(): string {
  return [
    `import { Given, When, Then } from '@cucumber/cucumber';`,
    `import { expect } from '@playwright/test';`,
    `import type { CustomWorld } from '../support/world';`,
    ``,
  ].join("\n");
}

/** Build a stable filename from the feature's name. */
function featureToStepsPath(featureName: string): string {
  const featureSlug = featureName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return path.resolve(STEPS_DIR, `${featureSlug}.steps.ts`);
}

/** Determine if a step (by its textual content or regex) already exists in code. */
function codeContainsStep(code: string, stepText: string): boolean {
  const hasPlaceholders = /<[^>]+>/.test(stepText);
  if (hasPlaceholders) {
    // Match the regex literal we would generate from this text.
    const pattern =
      "^" +
      escapeForRegex(stepText).replace(/<[^>]+>/g, "(.+)") +
      "$";
    const regexLiteral = `/${pattern}/i`;
    return code.includes(regexLiteral);
  }
  // Otherwise, match the string literal form.
  return code.includes(`'${escapeForSingleQuotes(stepText)}'`);
}

/** Dedup against code we've generated in this run too. */
function bufferContainsStep(buffer: string, stepText: string): boolean {
  return codeContainsStep(buffer, stepText);
}

/**
 * Iterate feature children (including nested Rules) and yield background/scenario blocks.
 * Accept read-only arrays to match @cucumber/messages types.
 */
function* iterateBlocks(
  children: ReadonlyArray<any>,
): Generator<{ type: "background" | "scenario"; steps: ReadonlyArray<any> }> {
  for (const child of children || []) {
    if ((child as any).background) {
      const bg = (child as any).background;
      yield { type: "background", steps: (bg.steps || []) as ReadonlyArray<any> };
    } else if ((child as any).scenario) {
      const sc = (child as any).scenario;
      yield { type: "scenario", steps: (sc.steps || []) as ReadonlyArray<any> };
    } else if ((child as any).rule) {
      const r = (child as any).rule;
      yield* iterateBlocks((r.children || []) as ReadonlyArray<any>);
    }
  }
}

async function scaffoldMissingStepsForFeatureFile(file: string) {
  const content = await fs.readFile(file, "utf-8");

  const parser = new Parser(
    new AstBuilder(generator),
    new GherkinClassicTokenMatcher(),
  );
  const gherkinDocument = parser.parse(content);
  const feature = gherkinDocument.feature;
  if (!feature) return;

  const stepDefsPath = featureToStepsPath(feature.name);
  const hasExisting = await fs.pathExists(stepDefsPath);
  const existingCode = hasExisting ? await fs.readFile(stepDefsPath, "utf-8") : "";

  let newSteps = "";

  // Collect Background and Scenario blocks
  const backgroundBlocks: Array<ReadonlyArray<any>> = [];
  const scenarioBlocks: Array<ReadonlyArray<any>> = [];

  for (const block of iterateBlocks((feature.children || []) as ReadonlyArray<any>)) {
    if (block.type === "background") backgroundBlocks.push(block.steps || []);
    if (block.type === "scenario") scenarioBlocks.push(block.steps || []);
  }

  // 1) Background steps (dedupe across backgrounds/rules)
  const seenBackgroundTexts = new Set<string>();
  for (const steps of backgroundBlocks) {
    let previousKeyword: "Given" | "When" | "Then" = "Given";
    for (const step of steps || []) {
      const text: string | undefined = (step && step.text) || undefined;
      if (!text) continue;
      if (seenBackgroundTexts.has(text)) continue;
      seenBackgroundTexts.add(text);

      const key = normalizeKeyword(step.keyword ?? "Given", previousKeyword);
      previousKeyword = key;

      const hasTable = !!(step as any).dataTable;
      const hasDocString = !!(step as any).docString;

      if (codeContainsStep(existingCode, text)) continue;
      if (bufferContainsStep(newSteps, text)) continue;

      const impl = generateStepImplementationNoAI(text, key, hasTable, hasDocString);
      newSteps += `\n${impl}`;
    }
  }

  // 2) Scenario / Scenario Outline steps
  for (const steps of scenarioBlocks) {
    let previousKeyword: "Given" | "When" | "Then" = "Given";
    for (const step of steps || []) {
      const text: string | undefined = (step && step.text) || undefined;
      if (!text) continue;

      const key = normalizeKeyword(step.keyword ?? "Given", previousKeyword);
      previousKeyword = key;

      const hasTable = !!(step as any).dataTable;
      const hasDocString = !!(step as any).docString;

      if (codeContainsStep(existingCode, text)) continue;
      if (bufferContainsStep(newSteps, text)) continue;

      const impl = generateStepImplementationNoAI(text, key, hasTable, hasDocString);
      newSteps += `\n${impl}`;
    }
  }

  if (newSteps.trim()) {
    const output = (hasExisting ? existingCode : baseHeader()) + newSteps;
    await fs.ensureDir(STEPS_DIR);
    await fs.writeFile(stepDefsPath, output);
    console.log(`✅ Updated ${path.basename(stepDefsPath)} with step definitions (Background, Scenarios, and Scenario Outlines with <placeholders>).`);
  } else {
    console.log(`ℹ️  No new steps needed for ${path.basename(stepDefsPath)}.`);
  }
}

async function main() {
  // Optional CLI arg: a specific .feature file path
  const arg = process.argv[2];

  if (arg) {
    const single = path.resolve(arg);
    if (!(await fs.pathExists(single))) {
      console.error(`❌ Feature file not found: ${single}`);
      process.exit(1);
    }
    await scaffoldMissingStepsForFeatureFile(single);
    return;
  }

  // Otherwise scaffold across all features
  const featurePaths = await glob(`${FEATURES_DIR}/**/*.feature`, {
    windowsPathsNoEscape: true,
  });
  if (featurePaths.length === 0) {
    console.log(`ℹ️  No .feature files found in ${FEATURES_DIR}`);
    return;
  }

  for (const file of featurePaths) {
    await scaffoldMissingStepsForFeatureFile(file);
  }
}

main().catch((err) => {
  console.error("❌ Failed to scaffold steps:", err);
  process.exit(1);
});
