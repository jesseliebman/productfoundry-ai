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
const REASON = ".reasons .reason:first-child";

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

test("ND-02 any words keep the choice, and the proposal and record say no fact is behind them", async ({ page }) => {
  await toFixes(page);
  await page.locator("#o-O1").press("Enter");
  await page.locator("#r-own").press("Enter");
  await page.keyboard.type("Because I said so ok");
  await expect(page.locator("#no-fact")).toHaveText("Your proposal will say no fact is behind it.");
  await next(page).press("Enter");
  await expect(page.locator(proposal)).toContainText("Because I said so ok");
  await expect(page.locator("#gap")).toHaveText("This reason doesn't point to a fact.");
  await expect(page.locator(".still")).toContainText("What fact is your reason based on?");
  expect(await record(page)).toContain("- That reason doesn't point to a fact [decided by you]");
  // No screen says anybody, or any AI, judged the words.
  await expect(page.locator("body")).not.toContainText(/good reason|strong reason|weak reason|AI (judged|checked|read|scored)/i);
});

test("ND-02 one press picks a fact, words can be added to it, and both survive as far as they should, by keyboard", async ({ page, context }) => {
  await toFixes(page);
  await page.locator("#o-O1").press("Enter");
  await expect(next(page)).toBeHidden();
  await page.locator("#r-S03").press("Enter");
  await expect(page.locator("#r-S03")).toBeFocused();
  await expect(next(page)).toBeVisible();
  await page.locator("#r-own").press("Enter");
  await expect(page.locator("#why")).toBeFocused();
  await expect(page.locator("#left")).toHaveText("Your fact is enough. Words are extra.");
  await expect(next(page)).toBeVisible();
  await page.keyboard.type("Ask Dana.");
  // Another fact, and the words stay.
  await page.locator("#r-S11").press("Enter");
  await expect(page.locator("#why")).toHaveValue("Ask Dana.");
  await next(page).press("Enter");
  for (const x of ["31% couldn't see what was left.", "The fact you picked.", "Ask Dana.", "Your own words."]) await expect(page.locator(proposal)).toContainText(x);
  await expect(page.locator("#gap")).toHaveCount(0);
  expect(page.url()).toContain("why=S11");
  expect(page.url()).not.toMatch(/Ask|Dana/);
  const other = await context.newPage();
  await other.goto(page.url());
  await expect(other.locator(proposal)).toContainText("This fact came with the link.");
  await expect(other.locator(proposal)).toContainText("The link left out somebody's own words.");
  await page.reload();
  await expect(page.locator(proposal)).toContainText("31% couldn't see what was left.");
  await expect(page.locator(proposal)).toContainText("Your own words weren't saved.");
});

test("ND-02 a hunch survives a reload, and a fact about another problem says so", async ({ page }) => {
  await toFixes(page);
  await page.locator("#o-O3").click(); await page.locator("#r-hunch").click();
  await page.reload();
  await expect(page.locator("#r-hunch")).toHaveAttribute("aria-pressed", "true");
  await page.locator("#r-S14").click(); await next(page).click();
  await expect(page.locator("#gap")).toHaveText("That fact is about a different problem.");
});

test("ND-02 a link shared with an older ready-made reason still opens with it", async ({ page }) => {
  await page.goto("about:blank");
  await page.goto("./#proposal?claim=guess&problem=F1&fix=O1&why=1");
  await expect(page.locator(proposal)).toContainText("It goes right at the problem.");
  await expect(page.locator(proposal)).toContainText("This reason came with the link.");
  await expect(page.locator("#gap")).toBeVisible();
  await page.locator("#back").click();
  await expect(page.locator(".why")).toContainText('The reason so far: "It goes right at the problem."');
});

const RATINGS = /right on the problem|helps a little|barely helps|fixes nothing/i;
for (const [width, height] of [[390, 844], [345, 740], [1280, 720]] as const)
  test(`ND-03 no rating before a pick, then the rating and why without scrolling, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await toFixes(page);
    expect(await page.locator("#app").innerText()).not.toMatch(RATINGS);
    // What a screen reader gets, hidden text and labels included.
    expect(await page.locator("body").ariaSnapshot()).not.toMatch(RATINGS);
    for (const [fix, said, why] of [["O4", "Fixes nothing yet.", "It finds out what stops people."], ["O3", "Barely helps.", "It doesn't show how much is left."], ["O1", "Right on the problem.", "It shows how much is left."]] as const) {
      // One press changes it.
      await page.locator(`#o-${fix}`).click();
      const told = page.locator(".why .told");
      await expect(told).toHaveCount(1);
      await expect(told).toContainText(said); await expect(told).toContainText(why);
      await expect(told).toBeInViewport({ ratio: 1 });
      await expect(page.locator("#app > [role=status]")).toContainText(`${said} ${why}`);
    }
    // A new problem hides it again.
    await page.locator("#back").click(); await page.locator("#f-F2").click(); await next(page).click();
    expect(await page.locator("body").ariaSnapshot()).not.toMatch(RATINGS);
  });

test("ND-03 going back to a fix with its main part gone never shows the old rating", async ({ page }) => {
  await toFixes(page);
  await page.locator("#o-O1").click(); await page.locator(REASON).click(); await next(page).click(); await next(page).click();
  await page.locator("#k-O1-R1").click();
  await page.locator(".progress button").nth(2).click();
  await expect(page.locator(".why .told")).toHaveText("The main part of your fix is gone.Sellers still can't see how much is left.");
  await expect(page.locator("main")).not.toContainText("Right on the problem");
});
