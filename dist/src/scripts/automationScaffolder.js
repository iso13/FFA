import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
// Fix __dirname for ESM compatibility
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// Accept .feature file path from CLI
const featureFilePath = process.argv[2];
if (!featureFilePath || !fs.existsSync(featureFilePath)) {
    console.error('❌ Please provide a valid .feature file path.');
    process.exit(1);
}
// Read feature file content
const featureContent = fs.readFileSync(featureFilePath, 'utf8');
// Extract step lines (very basic regex for Given/When/Then/And)
const stepLines = featureContent
    .split('\n')
    .filter((line) => /^\s*(Given|When|Then|And)\s+/.test(line))
    .map((line) => line.trim());
// Create target directory
const outputDir = path.join(__dirname, '..', 'src', 'steps', 'generated');
fs.mkdirSync(outputDir, { recursive: true });
// Build output file name from feature file name
const featureName = path.basename(featureFilePath, '.feature');
const outputPath = path.join(outputDir, `${featureName}.steps.ts`);
// Generate step definitions
const stepDefs = stepLines
    .map((step) => {
    const keyword = step.split(' ')[0];
    const stepText = step.replace(/^(Given|When|Then|And)\s+/, '');
    return `${keyword}('${stepText}', async function () {\n  // TODO: implement step\n});\n`;
})
    .join('\n');
const outputContent = `import { Given, When, Then, And } from '@cucumber/cucumber';

${stepDefs}
`;
fs.writeFileSync(outputPath, outputContent, 'utf8');
console.log(`✅ Step definitions generated: ${outputPath}`);
