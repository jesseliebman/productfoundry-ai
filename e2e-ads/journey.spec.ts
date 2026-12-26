import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => { await page.goto("./"); });
const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const PATH = [["#s-words"], ["#turn", "#check"], ["#t-deadline", "#out"], ["#p-you", "#w-twins"]];
async function walk(page: Page, path = PATH, each?: () => Promise<void>) {
  for (const step of path) { await each?.(); for (const c of step) { await page.locator(c).click(); await each?.(); } await page.locator("#next").click(); }
  await each?.();
}

test("a first-time visitor gets from the sheet to a proposal they can save", async ({ page }) => {
  await expect(page.locator("#next")).toBeHidden();
  await walk(page);
  await expect(page.locator("#plan")).toContainText("Test this: say “you” in the headline.");
  await expect(page.locator("#older, .mine, #all")).toHaveCount(0);
  const [file] = await Promise.all([page.waitForEvent("download"), page.locator("#save").click()]);
  const saved = readFileSync(await file.path(), "utf8");
  expect(saved).toContain("# Test this: say “you” in the headline");
  expect(saved).toContain("You: the trend and the reason. The trend is not the one the AI picked.");
  expect(saved).toContain("The app: first ad, test size, pass mark.");
  await expect(page.locator(".who-chose li")).toHaveCount(3);
  await expect(page.locator("#built")).toHaveAttribute("href", /stories\/best-ad\/$/);
});

test("the first pass finds what the sheet didn't say", async ({ page }) => {
  await page.locator("#s-words").click(); await page.locator("#next").click();
  await expect(page.locator(".fields")).toHaveCount(0);
  await page.locator("#turn").click();
  await expect(page.locator(".fields")).toContainText("74 characters");
  await expect(page.locator("#next")).toBeHidden();
  await page.locator("#check").click();
  await expect(h1(page)).toHaveText("The sheet said all 14 were live.");
  await expect(page.locator(".found section")).toHaveCount(3);
  await expect(page.locator(".found")).toContainText("Tea class");
});

test("taking out the best ad turns the deadline result around", async ({ page }) => {
  await walk(page, PATH.slice(0, 2));
  await page.locator("#t-deadline").click();
  await expect(page.locator(".halves")).toContainText("37");
  await expect(page.locator(".bars li")).toHaveCount(12);
  await page.locator("#out").click();
  await expect(page.locator(".halves")).toContainText("14");
  await expect(page.locator(".told")).toContainText("It falls apart.");
  await expect(page.locator(".bars li")).toHaveCount(11);
});

test("nobody gets past Ask it without taking out Holiday pies", async ({ page }) => {
  await walk(page, PATH.slice(0, 2));
  const fill = (c: string) => page.locator(c).evaluate((e) => getComputedStyle(e).backgroundColor);
  await page.locator("#t-you").click();
  await expect(page.locator("#next")).toBeHidden();
  await expect(page.locator("#hint")).toHaveText("Take out Holiday pies first.");
  await expect(page.locator(".progress button").nth(3)).toBeDisabled();
  expect(await fill("#out")).toBe("rgb(18, 56, 43)");
  expect(await fill("#t-you")).not.toBe("rgb(18, 56, 43)");
  await page.reload();
  await expect(page.locator("#next")).toBeHidden();
  await page.locator("#out").click();
  await expect(page.locator("#next")).toBeVisible();
  await expect(page.locator(".chart")).toContainText("96 of 276 signups");
  // Somebody who only asks about "you" is told where to see one fall apart.
  await expect(page.locator(".chart")).toContainText("Now ask about ads with a deadline. That one falls apart.");
  // Once is enough, even after a reload with it back in.
  await page.locator("#out").click(); await expect(page.locator("#next")).toBeVisible();
  await page.reload(); await expect(page.locator("#next")).toBeVisible();
});

test("agreeing with the AI takes one press for the reason, and every reason is in view", async ({ page }) => {
  await page.setViewportSize({ width: 345, height: 740 });
  await walk(page, PATH.slice(0, 3));
  await page.locator("#p-deadline").click();
  await expect(page.locator("#why-h")).toHaveText("You agreed with the AI. Why?");
  for (const r of await page.locator(".reason").all()) await expect(r).toBeInViewport({ ratio: 1 });
  await expect(page.locator("#next")).toBeHidden();
  await page.locator("#w-average").click();
  await expect(page.locator("#next")).toBeVisible();
});

test("each verdict folds the rest away, and it stays open once opened", async ({ page }) => {
  await walk(page, PATH.slice(0, 3));
  await page.locator("#p-you").click();
  const more = page.getByText("1 time in 330");
  await expect(more).toBeHidden();
  await page.getByText("How sure is this?").click();
  await expect(more).toBeVisible();
  await page.locator("#w-twins").click();
  await expect(more).toBeVisible();
});

test("the proposal is short on a phone, and a rating says it can't run yet", async ({ page }) => {
  await page.setViewportSize({ width: 345, height: 740 });
  await walk(page, PATH.slice(0, 3));
  for (const [t, why] of ["you", "deadline", "rating"].flatMap((t) => [[t, "average"], [t, "hunch"]] as const)) {
    await page.locator(`#p-${t}`).click(); await page.locator(`#w-${why}`).click(); await page.locator("#next").click();
    await expect(page.locator("#plan details[open]")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollHeight), `${t}, ${why}`).toBeLessThan(1700);
    if (t === "rating") await expect(page.locator(".needs")).toContainText("This can't run until somebody has a real rating and legal has checked it.");
    await page.locator("#again").click();
  }
});

test("agreeing with the AI is allowed, and the proposal says the numbers don't back it", async ({ page }) => {
  await walk(page, [...PATH.slice(0, 3), ["#p-deadline", "#w-hunch"]]);
  await expect(page.locator(".in")).toContainText("the numbers don't back it");
  await expect(page.locator("#plan")).toContainText("No fact is behind this yet.");
  await expect(page.locator("#plan")).toContainText("No gain we can show.");
});

for (const [trait, why] of [["you", "twins"], ["you", "average"], ["deadline", "hunch"], ["rating", "average"]] as const)
  test(`the saved plan says everything the screen does: ${trait}, ${why}`, async ({ page }) => {
    await walk(page, [...PATH.slice(0, 3), [`#p-${trait}`, `#w-${why}`]]);
    const [file] = await Promise.all([page.waitForEvent("download"), page.locator("#save").click()]);
    const saved = readFileSync(await file.path(), "utf8");
    const screen = await page.locator(".in > .sub, #plan p, #plan li").allTextContents();
    expect(screen.length).toBeGreaterThan(15);
    for (const line of screen) expect(saved).toContain(line);
  });

test("the page says how often luck would do it, and sets the rule before the test", async ({ page }) => {
  await walk(page, PATH.slice(0, 2));
  for (const [t, odds] of [["you", "1 time in 330"], ["deadline", "40 times in 100"], ["rating", "1 time in 165"]] as const) {
    await page.locator(`#t-${t}`).click();
    if (t === "you") await page.locator("#out").click();
    await expect(page.locator(".told")).toContainText(odds);
  }
  await page.locator("#next").click();
  await page.locator("#p-you").click(); await page.locator("#w-twins").click(); await page.locator("#next").click();
  await expect(page.locator("#plan")).toContainText("Show each version to 25,000 people");
  await expect(page.locator("#plan")).toContainText("at least 50 more people");
  await expect(page.locator("#plan")).toContainText("Maybe 5 to 135 more signups.");
});

test("a reload keeps your place, and a shared link starts at the beginning", async ({ page, context }) => {
  await walk(page);
  await page.reload();
  await expect(h1(page)).toHaveText("Here's what you'd propose.");
  await page.goBack();
  await expect(h1(page)).toHaveText("Which trend would you test first?");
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
  await expect(h1(page)).toHaveText("Here's what you'd propose.");
});

for (const width of [320, 375, 390, 768, 1280])
  test(`every state passes axe and fits, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    await walk(page, PATH, async () => {
      expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });
    const unfold = () => page.locator("#plan details").evaluateAll((all) => all.forEach((d) => d.setAttribute("open", "")));
    await unfold();
    expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    // The other two proposals say different things, so they're checked too.
    for (const [t, why] of [["deadline", "hunch"], ["rating", "average"]]) {
      await page.locator("#again").click(); await page.locator(`#p-${t}`).click(); await page.locator(`#w-${why}`).click(); await page.locator("#next").click(); await unfold();
      expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).analyze()).violations).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    }
    await page.locator(".progress button").nth(2).click();
    await page.locator("#all-s").click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });

for (const [width, height] of [[1280, 720], [390, 844], [375, 667]] as const)
  test(`what a press did is on the screen, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.locator("#s-sort").click(); await expect(page.locator(".told")).toBeInViewport({ ratio: 1 });
    await page.locator("#next").click();
    await page.locator("#turn").click(); await expect(page.locator("#check")).toBeInViewport({ ratio: 1 });
    await page.locator("#check").click(); await expect(h1(page)).toBeInViewport({ ratio: 1 }); await expect(h1(page)).toBeFocused(); await expect(page.locator(".found section").first()).toBeInViewport({ ratio: 1 });
    await page.locator("#next").click();
    for (const t of ["you", "deadline", "rating"]) { await page.locator(`#t-${t}`).click(); await expect(page.locator(".halves")).toBeInViewport({ ratio: 1 }); await expect(page.locator("#out")).toBeInViewport({ ratio: 1 }); }
    await page.locator("#out").click(); await expect(page.locator(".told")).toBeInViewport({ ratio: 1 });
    for (const t of ["you", "deadline", "rating"]) { await page.locator(`#t-${t}`).click(); await expect(page.locator(".told")).toBeInViewport({ ratio: 1 }); }
    await page.locator("#next").click();
    for (const t of ["rating", "deadline", "you"]) { await page.locator(`#p-${t}`).click(); await expect(page.locator(".why")).toBeInViewport({ ratio: 1 }); }
  });

test("nothing leaves the page", async ({ page }) => {
  const out: string[] = [];
  page.on("request", (r) => { if (!r.url().startsWith("http://127.0.0.1") && !r.url().startsWith("blob:")) out.push(r.url()); });
  await page.reload();
  await walk(page);
  expect(out).toEqual([]);
});

/** What a phone screen says in a size or a typeface it shouldn't. */
const oddType = (page: Page) => page.evaluate(() => {
  const out = new Set<string>(), words = document.createTreeWalker(document.querySelector("#app")!, NodeFilter.SHOW_TEXT);
  while (words.nextNode()) {
    const e = words.currentNode.parentElement!;
    if (!words.currentNode.textContent!.trim() || !e.checkVisibility() || e.closest(".sr")) continue;
    const { fontSize, fontStyle } = getComputedStyle(e), sizes = e.closest(".top, .path") ? ["15px", "25px"] : ["16px", "18px", "20px", "26px", "30px", "36px", "44px"];
    if (!sizes.includes(fontSize) || fontStyle !== "normal" || (e.closest("h1") && fontSize !== "36px")) out.add(`${fontSize} ${fontStyle}: ${e.textContent!.trim().slice(0, 40)}`);
  }
  return [...out];
});

test("a phone reads in a few sizes on every screen, and nothing is under 15px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await walk(page, PATH, async () => { expect(await oddType(page)).toEqual([]); });
});

test("a phone's header is the name, what is made up and the steps", async ({ page }) => {
  await page.setViewportSize({ width: 345, height: 740 });
  await expect(page.locator(".made-up")).toBeVisible();
  await expect(page.locator(".by")).toBeHidden();
  // It was 201px down.
  expect(await h1(page).evaluate((e) => e.getBoundingClientRect().top)).toBeLessThanOrEqual(155);
});

test("the real AI's results keep the bar they had to pass on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 345, height: 740 }); await page.goto("./ai-test/");
  await expect(page.getByRole("columnheader", { name: "The bar" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "None invented" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
