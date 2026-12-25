import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => { await page.goto("./"); });
const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const PATH = [["#s-words"], ["#f-headline"], ["#t-deadline", "#out"], ["#p-picture", "#w-twins"]];
async function walk(page: Page, path = PATH, each?: () => Promise<void>) {
  for (const step of path) { await each?.(); for (const c of step) { await page.locator(c).click(); await each?.(); } await page.locator("#next").click(); }
  await each?.();
}

test("a first-time visitor gets from the ask to a plan they can save", async ({ page }) => {
  await expect(page.locator("#next")).toBeHidden();
  await walk(page);
  await expect(page.locator("#plan")).toContainText("Add a picture.");
  await expect(page.locator(".mine")).toContainText("You chose what goes first, not what the AI picked.");
  const [file] = await Promise.all([page.waitForEvent("download"), page.locator("#save").click()]);
  expect(readFileSync(await file.path(), "utf8")).toContain("# Add a picture");
  await expect(page.locator("#built")).toHaveAttribute("href", /stories\/best-ad\/$/);
});

test("pressing a line the AI got right sends you back to look", async ({ page }) => {
  await page.locator("#s-words").click(); await page.locator("#next").click();
  await page.locator("#f-button").click();
  await expect(page.locator(".told")).toContainText("That one matches.");
  await expect(page.locator("#next")).toBeHidden();
  await page.locator("#f-headline").click();
  await expect(page.locator(".right")).toContainText("Save 20%");
});

test("taking out the best ad turns the deadline result around", async ({ page }) => {
  await walk(page, PATH.slice(0, 2));
  await page.locator("#t-deadline").click();
  await expect(page.locator(".halves")).toContainText("37.3");
  await expect(page.locator(".bars li")).toHaveCount(12);
  await page.locator("#out").click();
  await expect(page.locator(".halves")).toContainText("13.8");
  await expect(page.locator(".told")).toContainText("It falls apart.");
  await expect(page.locator(".bars li")).toHaveCount(11);
});

test("agreeing with the AI is allowed, and the plan says the numbers don't back it", async ({ page }) => {
  await walk(page, [...PATH.slice(0, 3), ["#p-deadline", "#w-hunch"]]);
  await expect(page.locator(".in")).toContainText("the numbers don't back it");
  await expect(page.locator("#plan")).toContainText("No fact is behind this yet.");
  await expect(page.locator("#plan")).toContainText("No gain we can show.");
});

test("a reload keeps your place, and a shared link starts at the beginning", async ({ page, context }) => {
  await walk(page);
  await page.reload();
  await expect(h1(page)).toHaveText("Here's your plan.");
  await page.goBack();
  await expect(h1(page)).toHaveText("What would you change first?");
  const other = await context.newPage();
  await other.goto(page.url());
  await expect(h1(other)).toHaveText("What does our best ad say?");
  await expect(other.locator("[aria-pressed=true]")).toHaveCount(0);
});

test("the whole journey works from the keyboard", async ({ page }) => {
  for (const c of [...PATH.flatMap((step) => [...step, "#next"])]) {
    await page.locator(c).focus();
    await expect(page.locator(c)).toBeFocused();
    await page.keyboard.press("Enter");
  }
  await expect(h1(page)).toBeFocused();
  await expect(h1(page)).toHaveText("Here's your plan.");
});

for (const width of [320, 375, 768, 1280])
  test(`every state passes axe and fits, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    await walk(page, PATH, async () => {
      expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });
    await page.locator("#all-s").click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });

for (const [width, height] of [[1280, 720], [375, 667]] as const)
  test(`what a press did is on the screen, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.locator("#s-answer").click(); await expect(page.locator(".told")).toBeInViewport({ ratio: 1 });
    await page.locator("#next").click();
    await page.locator("#f-page").click(); await expect(page.locator(".told")).toBeInViewport({ ratio: 1 });
    await page.locator("#f-headline").click(); await expect(page.locator(".told")).toBeInViewport({ ratio: 1 });
    await page.locator("#next").click();
    for (const t of ["picture", "deadline", "page"]) { await page.locator(`#t-${t}`).click(); await expect(page.locator(".halves")).toBeInViewport({ ratio: 1 }); await expect(page.locator("#out")).toBeInViewport({ ratio: 1 }); }
    await page.locator("#out").click(); await expect(page.locator(".told")).toBeInViewport({ ratio: 1 });
    await page.locator("#next").click();
    for (const t of ["page", "deadline", "picture"]) { await page.locator(`#p-${t}`).click(); await expect(page.locator(".why")).toBeInViewport({ ratio: 1 }); }
  });

test("nothing leaves the page", async ({ page }) => {
  const out: string[] = [];
  page.on("request", (r) => { if (!r.url().startsWith("http://127.0.0.1") && !r.url().startsWith("blob:")) out.push(r.url()); });
  await page.reload();
  await walk(page);
  expect(out).toEqual([]);
});
