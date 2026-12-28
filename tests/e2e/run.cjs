// tests/e2e/run.cjs
// E2E test runner for Family Money Manager.
// Runs all spec files in tests/e2e/ using the Playwright browser library.
//
// Usage:
//   npm run test:e2e   (requires Vite dev server on http://localhost:5173)

const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const BASE_URL = "http://localhost:5173";
const SPECS_DIR = path.join(__dirname);

async function main() {
  const specFiles = fs
    .readdirSync(SPECS_DIR)
    .filter((f) => f.endsWith(".spec.cjs"))
    .sort();

  if (specFiles.length === 0) {
    console.log("No spec files found in tests/e2e/");
    process.exit(0);
  }

  console.log(`Found ${specFiles.length} spec file(s): ${specFiles.join(", ")}\n`);

  let totalPassed = 0;
  let totalFailed = 0;
  const specResults = [];

  const browser = await chromium.launch({ headless: true });

  for (const specFile of specFiles) {
    const specPath = path.join(SPECS_DIR, specFile);
    // Clear require cache so each spec gets a fresh module load
    delete require.cache[require.resolve(specPath)];

    const context = await browser.newContext({
      viewport: { width: 375, height: 667 },
    });
    const page = await context.newPage();

    let passed = 0;
    let failed = 0;
    const checks = [];

    function check(name, condition, detail = "") {
      if (condition) {
        passed++;
        checks.push(`  PASS: ${name}${detail ? " - " + detail : ""}`);
        console.log(`  PASS: ${name}`);
      } else {
        failed++;
        checks.push(`  FAIL: ${name}${detail ? " - " + detail : ""}`);
        console.log(`  FAIL: ${name}`);
      }
    }

    console.log(`\n=== ${specFile} ===`);

    try {
      // Each spec exports a function `run(page, check, BASE_URL)` that performs its tests.
      const spec = require(specPath);
      if (typeof spec.run === "function") {
        await spec.run(page, check, BASE_URL);
      } else {
        console.log(`  WARNING: ${specFile} does not export a \`run\` function`);
      }
    } catch (err) {
      console.error(`  ERROR running ${specFile}:`, err.message);
      failed++;
      checks.push(`  ERROR: ${specFile} - ${err.message}`);
    }

    totalPassed += passed;
    totalFailed += failed;
    specResults.push({ specFile, passed, failed, checks });

    await context.close();
  }

  await browser.close();

  // Summary
  console.log(`\n========================================`);
  console.log(`E2E TEST SUMMARY`);
  console.log(`========================================`);
  console.log(`Total passed: ${totalPassed}`);
  console.log(`Total failed: ${totalFailed}`);
  console.log(`Specs run:    ${specResults.length}`);

  for (const result of specResults) {
    console.log(`\n  ${result.specFile}: ${result.passed} passed, ${result.failed} failed`);
  }

  process.exit(totalFailed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
