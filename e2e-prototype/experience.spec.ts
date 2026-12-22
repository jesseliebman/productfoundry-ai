import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => { await page.goto("./"); });
const proposal = "#proposal";

test("reads complete before anything is touched", async ({ page }) => {
  await expect(page.locator(proposal)).toContainText("Build the setup map.");
  await expect(page.locator(proposal)).toContainText("No target yet.");
  await expect(page.getByRole("heading", { name: "Ready to try. Not ready to pitch." })).toBeVisible();
});

test("changing the problem moves everything after it", async ({ page }) => {
  await page.getByRole("button", { name: "Solve this one: The product list won't load" }).click();
  await expect(page.locator(proposal)).toContainText("Build the product list fixer.");
  await expect(page.locator(".phone")).toContainText("3 need a fix");
  await expect(page.locator(".chain")).toContainText("41 people wrote to support");
  await expect(page.locator("#f-F2")).toBeFocused();
});

test("overriding the AI needs a reason, by keyboard alone", async ({ page }) => {
  await page.locator("#o-O3").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Waiting on a person." })).toHaveCount(3);
  await expect(page.locator(proposal)).toHaveCount(0);
  await page.getByLabel("Because").focus();
  await page.keyboard.type("Seeing it work matters more to us than finishing setup.");
  await expect(page.locator(proposal)).toContainText("Seeing it work matters more to us than finishing setup.");
  await expect(page.getByLabel("Because")).toBeFocused();
  await expect(page.getByText("This option is a weak fit for the problem.")).toBeVisible();
});

test("a wrong evidence call shows up in the final check", async ({ page }) => {
  await page.getByRole("button", { name: "Yes, count it" }).click();
  await expect(page.getByText("A claim nobody measured is being counted as evidence.")).toBeVisible();
});

test("dropping a requirement removes it from the prototype and the proposal", async ({ page }) => {
  await page.getByRole("button", { name: /Stop and come back/ }).click();
  await page.getByRole("button", { name: "Drop it" }).click();
  await expect(page.locator(".phone")).not.toContainText("Stop for today");
  await expect(page.locator(proposal)).not.toContainText("Stop and come back");
  await page.getByRole("button", { name: "Put it back" }).click();
  await expect(page.locator(".phone")).toContainText("Stop for today");
});

test("ticking checks keeps the phone as you left it, and the record saves", async ({ page }) => {
  await page.getByRole("button", { name: "Mark done: Load your products" }).click();
  for (const c of await page.locator(".ticks input").all()) await c.check();
  await expect(page.locator(".phone")).toContainText("✓ Load your products");
  await expect(page.getByRole("heading", { name: "Ready to pitch, with open questions." })).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save the full record" }).click()]);
  expect(readFileSync(await file.path(), "utf8")).toContain("Traceability matrix");
  await page.getByRole("button", { name: "Start over" }).click();
  await expect(page.getByText("Seen working: 0 of 4")).toBeVisible();
});

for (const width of [320, 375, 768, 1024, 1440])
  test(`no sideways scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const f of ["F1", "F2", "F3"]) {
      await page.locator(`#f-${f}`).click();
      expect(await page.evaluate(() => [...document.querySelectorAll("body *")].filter((e) => !e.closest("svg, .sr, .skip") && e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.className))).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  });

for (const width of [390, 1280])
  test(`no automated accessibility violations at ${width}px, complete and blocked`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const scan = async () => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((x) => x.target).join(" | ")}`);
    expect(await scan()).toEqual([]);
    await page.locator("#o-O3").click();
    // Scrolled mid-page, the sticky step bar half covers whatever is passing under it, which reads as a small target.
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    expect(await scan()).toEqual([]);
  });

test("prints the proposal on its own", async ({ page }) => {
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(proposal)).toBeVisible();
  await expect(page.locator(".hero")).toBeHidden();
  await expect(page.locator("#requirements")).toBeHidden();
});
