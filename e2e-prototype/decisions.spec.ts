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
const scan = async (page: Page) => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((x) => x.target).join(" | ")}`);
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

test("ND-02 a link from before facts keeps every pick, and asks for the fact it never had", async ({ page }) => {
  const visit = async (hash: string) => { await page.goto("about:blank"); await page.goto(`./#proposal?${hash}`); };
  await visit("claim=guess&problem=F1&fix=O1&why=1&out=O1-R3");
  await expect(page.locator(".count")).toHaveText("Step 3 of 5: The fix");
  await expect(page.locator("#o-O1")).toHaveText("Picked in this link");
  await expect(page.locator(".why .lock")).toHaveText("This is an older link. Pick the fact behind this choice.");
  await expect(page.locator("body")).not.toContainText("It goes right at the problem.");
  await page.locator("#r-S11").click(); await next(page).click();
  await expect(page.locator(proposal)).toContainText("Left out: stop and come back.");
  await expect(page.locator("#gap")).toHaveCount(0);
  // Two of the old sentences were already a fact and a hunch. Those links open where they always did.
  await visit("claim=guess&problem=F2&fix=O2&why=2");
  await expect(page.locator(proposal)).toContainText("41 people wrote in about their list.This fact came with the link.");
  await visit("claim=guess&problem=F1&fix=O3&why=3");
  await expect(page.locator(proposal)).toContainText("It's a hunch. I haven't checked.");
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

for (const [width, height] of [[345, 740], [390, 844], [1280, 720]] as const)
  test(`ND-04 the fact against each problem shows before one is picked, and again in the proposal, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.locator("#j-assumption").click(); await next(page).click();
    await expect(page.locator(".cards [aria-pressed=true]")).toHaveCount(0);
    await expect(page.locator(".card .but")).toHaveText(Array(3).fill("But 58% waited on somebody else."));
    await expect(page.locator(".card .but").first()).toBeInViewport({ ratio: 1 });
    await page.locator("#f-F1").click(); await next(page).click();
    await page.locator("#o-O1").click(); await page.locator(REASON).click(); await next(page).click();
    await expect(page.locator("#against")).toBeVisible();
    expect(await page.locator("#against").evaluate((x) => !!x.closest("details"))).toBe(false);
    // "Hand a step to somebody" is in this fix because of that very fact, so the proposal can't say nothing deals with it. Leave it out and it's true again.
    await expect(page.locator("#against + p")).toHaveText('"Hand a step to somebody" is for that.');
    await next(page).click(); await page.locator("#k-O1-R2").click(); await page.locator("#back").click();
    await expect(page.locator("#against + p")).toHaveText("Seeing what's left won't fix that.");
  });

test("ND-05 the test's rule is on its card before it's picked, then in the proposal, on paper and in the record", async ({ page }) => {
  await toFixes(page);
  await expect(page.locator(".cards [aria-pressed=true]")).toHaveCount(0);
  const says = ["38% finish today, about 8 of 20.", "13 or more finish: build the fix.", "10 to 12: fix what stopped them, test again.", "Fewer than 10: stop.", "20 sellers can show what stops people.", "They can't prove a small gain.", "Helping by hand may push the count up."];
  for (const x of says) await expect(page.locator(".card", { hasText: "Two-week test" })).toContainText(x);
  await page.locator("#o-O4").click(); await page.locator(REASON).click(); await next(page).click();
  await expect(page.locator(proposal)).toContainText("Target: 13 of 20 in the test.");
  const md = await record(page);
  for (const x of says) { await expect(page.locator(`${proposal} .rule`)).toContainText(x); expect(md).toContain(x); }
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(`${proposal} .rule`)).toBeVisible();
  await page.emulateMedia({ media: null });
  await next(page).click(); await page.locator("#k-O4-R3").click(); await page.locator("#back").click();
  await expect(page.locator(`${proposal} .rule`)).toContainText("You left out the count, so nobody can use this rule.");
});

for (const [width, height] of [[345, 740], [390, 844], [1280, 720]] as const)
  test(`ND-06 the first screen says whose demo it is, and nothing gets pushed off it, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.route(/case-studies\/productfoundry-ai\/$/, (r) => r.fulfill({ contentType: "text/html", body: "<h1>Case study</h1>" }));
    const by = page.locator(".by"), LINE = "A demo by Jesse Liebman. It shows how to check a claim before building on it. How I made it";
    await expect(by).toHaveText(LINE);
    await expect(by).toBeInViewport({ ratio: 1 });
    // Two lines at most, by the text itself and not the link's padding.
    expect(await by.evaluate((x) => { const r = document.createRange(); r.selectNodeContents(x.firstChild!); const top = r.getBoundingClientRect().top; r.selectNodeContents(x.querySelector("a")!); return Math.round(([...r.getClientRects()].pop()!.top - top) / parseFloat(getComputedStyle(x).lineHeight)) + 1; })).toBeLessThanOrEqual(2);
    for (const id of ["#j-assumption", "#j-evidence"]) await expect(page.locator(id)).toBeInViewport({ ratio: 1 });
    const heard = async () => (await page.locator("body").ariaSnapshot()).split("A demo by Jesse Liebman").length - 1;
    expect(await heard()).toBe(1);
    await page.locator("#j-assumption").click(); await next(page).click();
    await expect(by).toBeHidden();
    expect(await heard()).toBe(0);
    await page.locator("#back").click();
    await page.locator("#how").press("Enter");
    await expect(page.getByRole("heading", { name: "Case study" })).toBeVisible();
    // The browser's own Back comes back to the choice.
    await page.goBack();
    await expect(page.locator("#j-assumption")).toHaveAttribute("aria-pressed", "true");
  });

for (const width of [320, 345, 390, 1280])
  test(`the changed screens have no sideways scroll and no accessibility violations at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const check = async (at: string) => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), at).toBeLessThanOrEqual(0);
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((x) => x.target).join(" | ")}`), at).toEqual([]);
    };
    await toFixes(page);
    await page.locator("#o-O3").click(); await page.locator("#r-hunch").click(); await check("a weak fix and a hunch");
    await page.locator("#r-S14").click(); await page.locator("#r-own").click(); await page.locator("#why").fill("And my own words."); await check("a fact and words");
    await next(page).click(); await check("proposal, a fact about another problem");
    await page.locator("#fix-fit").click(); await page.locator("#o-O4").click(); await page.locator("#r-hunch").click(); await next(page).click(); await check("proposal, the test");
    await next(page).click(); await page.locator("#k-O4-R3").click(); await page.locator("#back").click(); await check("proposal, the count left out");
  });

for (const [width, height] of [[320, 700], [390, 844], [1280, 720]] as const)
  test(`ND-08, ND-09 the proposal shows what the fix goes after, and leaving a part out shows on it, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await toFixes(page);
    await page.locator("#o-O1").click(); await page.locator(REASON).click(); await next(page).click();
    const fact = (t: string) => page.locator(`${proposal} .fact`, { hasText: t }), says = page.locator("#reach-says");
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    await expect(page.locator(`${proposal} .fact`)).toHaveCount(7);
    await expect(says).toHaveText("All 3 facts about your problem.");
    await expect(fact("58%")).toHaveClass("fact after"); await expect(fact("58%")).toContainText('"Hand a step to somebody"');
    await expect(fact("41 people")).toContainText("Not in this fix.");
    expect(await fits()).toBe(true); expect(await scan(page)).toEqual([]);
    // Leaving it out says what comes loose there and then, and again on the proposal.
    await next(page).click(); await page.locator("#k-O1-R2").click();
    await expect(page.locator("main")).toContainText("Nothing goes after this now: 58% waited on somebody else.");
    await page.locator("#back").click();
    await expect(says).toHaveText("2 of the 3 facts about your problem.");
    await expect(fact("58%")).toHaveClass("fact dropped"); await expect(fact("58%")).toContainText('You left out "Hand a step to somebody".');
    expect(await fits()).toBe(true); expect(await scan(page)).toEqual([]);
    expect(await record(page)).toContain('Nothing goes after it now that "Hand a step to somebody" is left out');
    await next(page).click(); await page.locator("#k-O1-R2").click(); await page.locator("#back").click();
    await expect(fact("58%")).toHaveClass("fact after");
  });

test("ND-08 a test goes after none of it yet, and says so", async ({ page }) => {
  await toFixes(page);
  await page.locator("#o-O4").click(); await page.locator(REASON).click(); await next(page).click();
  await expect(page.locator("#reach-says")).toHaveText("None of it yet. A test finds out what matters.");
  await expect(page.locator(".fact.after, .fact.dropped")).toHaveCount(0);
  expect(await scan(page)).toEqual([]);
});
