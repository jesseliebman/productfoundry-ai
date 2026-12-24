import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/** The decisions themselves: what's on the screen before one is made, and what the page says about it afterwards. */
test.beforeEach(async ({ page }) => { await page.goto("./"); });
const next = (page: Page) => page.locator("#next");
const proposal = "#proposal";
/** Up to the fixes, with a problem picked. */
async function toFixes(page: Page, problem = "F1") {
  await page.locator("#j-assumption").click(); await next(page).click();
  await page.locator(`#f-${problem}`).click(); await next(page).click();
}
async function record(page: Page) {
  if (!(await page.locator("#save").isVisible())) await page.locator("#more-facts-s").click();
  const [file] = await Promise.all([page.waitForEvent("download"), page.locator("#save").click()]);
  return readFileSync(await file.path(), "utf8");
}
const REASON = "#r-1";

for (const [fix, before, after] of [
  ["O1", "Your fix goes right at the problem.", "The main part of your fix is gone."],
  ["O2", "This fix mostly misses the problem.", "This fix misses the problem, and its main part is gone."],
  ["O4", "A test first. Nothing's fixed yet.", "A test with nobody counting who finishes."],
] as const)
  test(`ND-01 ${fix}: leaving out the main part changes the banner, the summary and the record`, async ({ page }) => {
    const main = fix === "O4" ? "O4-R3" : `${fix}-R1`, first = page.locator(".score .told").first();
    await toFixes(page);
    await page.locator(`#o-${fix}`).click(); await page.locator(REASON).click(); await next(page).click();
    await expect(first).toContainText(before);
    await next(page).click();
    await page.locator(`#k-${main}`).click();
    await page.locator("#back").click();
    await expect(first).toContainText(after);
    await expect(first).toHaveClass(/bad/);
    await expect(first).not.toContainText(before);
    await expect(page.locator(`${proposal} header`)).toContainText(after);
    await expect(page.locator(".still")).toContainText("That was the main part.");
    expect(await record(page)).toContain(`- How it looks now: ${after} [`);
    // Put back, and everything is as it was.
    await next(page).click(); await page.locator(`#k-${main}`).click(); await page.locator("#back").click();
    await expect(first).toContainText(before);
  });

test("ND-01 what was kept can all work without the page saying the fix does", async ({ page }) => {
  await toFixes(page);
  await page.locator("#o-O1").click(); await page.locator(REASON).click(); await next(page).click(); await next(page).click();
  for (const r of ["R1", "R2"]) await page.locator(`#k-O1-${r}`).click();
  await page.getByRole("button", { name: "Stop for today" }).click(); await page.locator("#v-O1-R3").click();
  await expect(page.locator(".told")).toHaveText("What you kept works.The main part is still left out.");
});
