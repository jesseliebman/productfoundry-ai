import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => { await page.goto("./"); });
const next = (page: Page) => page.locator("#next");
const proposal = "#proposal";
/** One choice, then the one button, on every screen. */
const PATH = ["#j-assumption", "#f-F1", "#o-O1"] as const;
async function walk(page: Page, choices: readonly string[] = PATH, each?: (i: number) => Promise<void>) {
  for (const [i, c] of choices.entries()) { await each?.(i); await page.locator(c).click(); await next(page).click(); }
}
/** The parts of the proposal that stay closed until somebody wants one. */
const open = (page: Page, id: "try" | "swap" | "facts") => page.locator(`#more-${id}-s`).click();
const scan = async (page: Page) => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((x) => x.target).join(" | ")}`);

test("a first-time visitor can finish by making one choice a screen", async ({ page }) => {
  await expect(page.getByText("Fact or guess? You decide.")).toBeVisible();
  await expect(next(page)).toBeHidden();
  await walk(page);
  await expect(page.locator(proposal)).toContainText("Build the setup map.");
  await expect(page.locator(proposal)).toContainText("Nobody has set a target yet");
  await expect(page.getByText("You haven't tried 3 of the 3 things it has to do.")).toBeVisible();
});

for (const [width, height] of [[1280, 720], [375, 667]] as const)
  test(`every screen says what to do, and shows what you did, without scrolling, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const prompts = ["Fact or guess? You decide.", "Pick one to fix.", "Pick one to build."];
    await walk(page, PATH, async (i) => {
      await expect(page.getByRole("heading", { level: 1 })).toBeInViewport({ ratio: 1 });
      await expect(prompts[i] ? page.getByText(prompts[i]!) : next(page)).toBeInViewport({ ratio: 1 });
    });
    await page.locator(".progress button").first().click();
    for (const id of ["#j-evidence", "#j-assumption"]) { await page.locator(id).click(); await expect(page.locator(".told")).toBeInViewport({ ratio: 1 }); }
    await next(page).click();
    for (const id of ["#f-F2", "#f-F3", "#f-F1"]) { await page.locator(id).click(); await expect(page.locator(id)).toHaveText("You picked this"); await expect(page.locator(id)).toBeInViewport({ ratio: 1 }); await expect(next(page)).toBeInViewport({ ratio: 1 }); }
    await next(page).click();
    // Going against the AI asks for a reason right where you pressed.
    for (const id of ["#o-O2", "#o-O3"]) { await page.locator(id).click(); await expect(page.locator("#why")).toBeInViewport({ ratio: 1 }); }
  });

test("a different problem leads to a different fix and a different phone", async ({ page }) => {
  await page.locator("#j-assumption").click(); await next(page).click();
  await page.getByRole("button", { name: "Fix this one: The product list won't load" }).click();
  await expect(page.locator("#f-F2")).toBeFocused();
  await next(page).click();
  await expect(page.locator(".card", { hasText: "The AI would pick this" })).toContainText("Product list fixer");
  await page.locator("#o-O2").click(); await next(page).click(); await open(page, "try");
  await expect(page.locator(".phone")).toContainText("3 need a fix");
  await page.locator("#k-O2-R2").click();
  await expect(page.locator(".phone")).not.toContainText("3 need a fix");
});

test("going against the AI stops the work until there's a reason, by keyboard alone", async ({ page }) => {
  for (const id of ["#j-assumption", "#f-F1"]) { await page.locator(id).focus(); await page.keyboard.press("Enter"); await next(page).focus(); await page.keyboard.press("Enter"); }
  await page.locator("#o-O3").press("Enter");
  await expect(next(page)).toBeHidden();
  const why = page.getByLabel("You went against the AI. Why?");
  await why.focus();
  await page.keyboard.type("Seeing it work matters more to us than finishing setup.");
  await expect(why).toBeFocused();
  await expect(next(page)).toBeVisible();
  await next(page).press("Enter");
  await expect(page.locator(proposal)).toContainText("Seeing it work matters more to us than finishing setup.");
  await expect(page.getByText("This fix mostly misses the problem you picked.")).toBeVisible();
});

test("a guess called a fact comes back at the end", async ({ page }) => {
  await walk(page, ["#j-evidence", ...PATH.slice(1)]);
  await expect(page.getByText(/nobody ever measured it/)).toBeVisible();
});

test("going with the AI asks for nothing, and the proposal doesn't make up a reason", async ({ page }) => {
  await walk(page, PATH.slice(0, 2));
  await page.locator("#o-O1").click();
  await expect(page.locator("#why")).toHaveCount(0);
  await next(page).click();
  await expect(page.locator(proposal)).toContainText("You agreed with the AI, and nobody asked you why.");
});

test("what you leave out is gone, what you tick stays, and the record saves", async ({ page }) => {
  await walk(page);
  await open(page, "try");
  await page.locator("#k-O1-R3").click();
  await expect(page.locator(".phone")).not.toContainText("Stop for today");
  await page.getByRole("button", { name: "Put it back: Stop and come back" }).click();
  await expect(page.locator(".phone")).toContainText("Stop for today");
  await page.getByRole("button", { name: "Mark done: Load your products" }).click();
  for (const c of await page.getByLabel("It works").all()) await c.check();
  await expect(page.locator(".phone")).toContainText("✓ Load your products");
  await expect(page.getByText(/You haven't tried/)).toHaveCount(0);
  await open(page, "facts");
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save the full record" }).click()]);
  expect(readFileSync(await file.path(), "utf8")).toContain("Traceability matrix");
  await expect(page.getByText("Saved to your downloads.")).toBeVisible();
});

test("everything it has to do can say why it's there, and swapping the problem swaps the list", async ({ page }) => {
  await walk(page);
  await open(page, "try");
  const whys = page.locator(".reqs details");
  await expect(whys).toHaveCount(3);
  for (const w of await whys.all()) {
    await w.locator("summary").click();
    await expect(w.locator("small").first()).toBeVisible();
  }
  await open(page, "swap");
  await page.locator("#swap-F2").click();
  const cells = page.getByRole("row", { name: /^It has to/ }).getByRole("cell");
  await expect(cells).toHaveCount(2);
  expect(await cells.nth(0).innerText()).not.toBe(await cells.nth(1).innerText());
});

test("the last thing it has to do can't be left out, and Back works", async ({ page }) => {
  await walk(page);
  await open(page, "try");
  for (const r of ["R1", "R2"]) await page.locator(`#k-O1-${r}`).click();
  await expect(page.getByText("Keep at least one.")).toBeVisible();
  await expect(page.locator("#k-O1-R3")).toHaveCount(0);
  await page.goBack();
  await expect(page.locator("#o-O1")).toHaveText("You picked this");
  await page.locator("#back").click();
  await expect(page.locator("#f-F1")).toHaveText("You picked this");
});

for (const width of [320, 375, 768, 1280])
  test(`no sideways scroll and no accessibility violations on any screen at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const check = async (at: string) => { expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), at).toBeLessThanOrEqual(0); expect(await scan(page), at).toEqual([]); };
    await walk(page, PATH, async (i) => { await check(`screen ${i + 1}`); });
    await check("proposal");
    for (const x of ["try", "swap", "facts"] as const) await open(page, x);
    await check("proposal, everything open");
    await page.locator("#swap-F2").click();
    await check("proposal, another problem");
  });

test("prints the proposal on its own", async ({ page }) => {
  await walk(page);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(proposal)).toBeVisible();
  for (const x of [".top", ".path", ".bar", ".still", "#more-swap"]) await expect(page.locator(x)).toBeHidden();
});

for (const [width, height] of [[1280, 720], [375, 667]] as const)
  test(`changing the decision changes the requirements, the cost and the phone, on the screen, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await walk(page);
    await open(page, "swap");
    await expect(page.locator(".change table")).toHaveCount(0);
    await page.locator("#swap-F2").click();
    await expect(page.locator(".change tbody tr").first()).toBeInViewport({ ratio: 1 });
    await expect(page.locator(".change tbody tr").first()).toHaveText("BuildSetup mapProduct list fixer");
    await expect(page.locator(".change")).toContainText("MediumBig");
    await expect(page.locator(proposal)).toContainText("Build the product list fixer.");
    await open(page, "try");
    await expect(page.locator(".reqs")).toContainText("Fix it without starting over");
    await expect(page.locator(".reqs")).not.toContainText("Hand a step to somebody");
    await expect(page.locator(".phone")).toContainText("3 need a fix");
    await page.locator("#swap-F1").click();
    await expect(page.locator(".change table")).toHaveCount(0);
  });

test("swapping the problem and back keeps what you wrote, by keyboard alone", async ({ page }) => {
  await walk(page, PATH.slice(0, 2));
  await page.locator("#o-O2").click();
  await page.locator("#why").fill("My own reason, in my own words.");
  await next(page).click();
  await open(page, "swap");
  await page.locator("#swap-F3").press("Enter");
  await expect(page.locator("#swap-F3")).toBeFocused();
  await expect(page.locator(proposal)).not.toContainText("My own reason");
  await page.locator("#swap-F1").press("Enter");
  await expect(page.locator(proposal)).toContainText("My own reason, in my own words.");
});

for (const width of [320, 375, 1280])
  test(`the last screen leads to the case study, and going round again clears nothing, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 667 });
    await walk(page);
    const read = page.getByRole("link", { name: "Read how I built this" });
    await expect(read).toHaveAttribute("href", /case-studies\/productfoundry-ai\/$/);
    await expect(read).toBeInViewport({ ratio: 1 });
    await expect(next(page)).toBeHidden();
    const again = page.getByRole("button", { name: "Try another" });
    await expect(again).toBeInViewport({ ratio: 1 });
    await again.press("Enter");
    await expect(page.getByRole("heading", { name: "Which problem would you fix first?" })).toBeFocused();
    await expect(page.locator("#f-F1")).toHaveText("You picked this");
    await expect(read).toBeHidden();
  });
