// tests/e2e/budgets-goals.spec.cjs
// Formal end-to-end test for Budgets and Goals tabs.
// Covers: tab navigation, budget table, goal cards, time travel (month selector),
// inline-style minimization (craft floor compliance).
//
// Exports: run(page, check, BASE_URL)

const PASSWORD = "TestPass123!";
const TEST_NAME = "Test User";

async function completeAuth(page) {
  await page.waitForLoadState("networkidle");

  // Setup screen: create a new vault
  if ((await page.locator("text=Create my vault").count()) > 0) {
    await page.fill("input[type=text]", TEST_NAME);
    await page.locator("input[type=password]").nth(0).fill(PASSWORD);
    await page.locator("input[type=password]").nth(1).fill(PASSWORD);
    await page.click("text=Create my vault");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(1500);
  }

  // Unlock screen: enter the password we just created
  if ((await page.locator("text=Unlock").count()) > 0) {
    await page.locator("input[type=password]").nth(0).fill(PASSWORD);
    await page.click("text=Unlock");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(1500);
  }

  // Verify we reached the home page
  await page.waitForSelector("text=Import PDF Stmt", { timeout: 15000 });
}

async function countInlineStyles(page) {
  return await page.locator("[style]").count();
}

async function run(page, check, BASE_URL) {
  await page.goto(BASE_URL);
  await completeAuth(page);

  // --- Home tab: Budgets and Goals tabs visible, Assets/Expenses removed ---
  check("Home page loaded", true);
  check("Budgets tab visible", (await page.locator("text=Budgets").count()) > 0);
  check("Goals tab visible", (await page.locator("text=Goals").count()) > 0);
  check("No Assets tab", (await page.locator("text=Assets").count()) === 0);
  check("No Expenses tab", (await page.locator("text=Expenses").count()) === 0);

  // --- Budgets tab ---
  await page.click(".top-nav-item:has-text('Budgets')");
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1000);

  check("Budgets heading", (await page.locator("h2:has-text('Budgets')").count()) > 0);
  check("Budget table present", (await page.locator("table.budget-table").count()) > 0);
  check("Income category row", (await page.locator("text=Income").count()) > 0);
  check("Fixed spend category row", (await page.locator("text=Fixed spend").count()) > 0);
  check("Variable spend category row", (await page.locator("text=Variable spend").count()) > 0);
  check("Savings & debt category row", (await page.locator("text=Savings & debt").count()) > 0);
  check("Surplus row", (await page.locator("text=Surplus").count()) > 0);
  check("Month selector", (await page.locator('input[type="month"]').count()) > 0);
  check("Add budget line button", (await page.locator("text=Add budget line").count()) > 0);
  check("Add income/asset button", (await page.locator("text=Add income/asset").count()) > 0);
  check("Log expense button", (await page.locator("text=Log expense").count()) > 0);

  const budgetsInline = await countInlineStyles(page);
  check("Minimal inline styles on Budgets (<20)", budgetsInline < 20, `(found ${budgetsInline})`);

  // --- Goals tab ---
  await page.click(".top-nav-item:has-text('Goals')");
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1000);

  check("Goals heading", (await page.locator("h2:has-text('Goals')").count()) > 0);
  check("Goal card present", (await page.locator(".goal-card").count()) > 0);
  check("Progress track present", (await page.locator(".goal-progress-track").count()) > 0);
  check("Month reached visible", (await page.locator("text=Month reached").count()) > 0);
  check("Add goal button", (await page.locator("text=Add goal").count()) > 0);
  check("Month selector on Goals", (await page.locator('input[type="month"]').count()) > 0);

  check("New phone goal", (await page.locator("text=New phone").count()) > 0);
  check("Gaming console goal", (await page.locator("text=Gaming console").count()) > 0);
  check("Emergency fund goal", (await page.locator("text=Emergency fund").count()) > 0);

  const goalsInline = await countInlineStyles(page);
  check("Minimal inline styles on Goals (<20)", goalsInline < 20, `(found ${goalsInline})`);

  // --- Time travel: month selector changes value ---
  await page.click(".top-nav-item:has-text('Budgets')");
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1000);

  const monthInput = page.locator('input[type="month"]').nth(0);
  await monthInput.fill("2026-01");
  await page.waitForTimeout(1000);
  check("Month selector changes value", (await monthInput.inputValue()) === "2026-01");
}

module.exports = { run };
