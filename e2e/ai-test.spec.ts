import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("leads with the result, and says what it is and isn't", async ({ page }) => {
  await page.goto("./ai-test/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("A real AI read all 50 ads exactly right.");
  await expect(page.locator(".sub")).toContainText("But 50 made-up ads is a small test.");
  await expect(page.locator("main")).toContainText("Claude Opus 5.6, December 25, 2026");
  await expect(page.locator(".sheet tbody tr")).toHaveCount(9);
  for (const img of await page.locator(".reading img").all()) { await img.scrollIntoViewIfNeeded(); await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(300); }
  await page.locator("#demo").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("What does our best ad say?");
});

test("the first pass and the end of the demo link to it, and Back keeps your place", async ({ page }) => {
  await page.goto("./");
  const press = async (...ids: string[]) => { for (const id of ids) await page.locator(id).click(); };
  const there = async (link: string, h1: string) => {
    await page.locator(link).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("A real AI read all 50 ads exactly right.");
    await page.goBack();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
  };
  await press("#s-words");
  await there("#real-pass", "Right now it's only an image.");
  await press("#turn", "#check", "#next", "#t-deadline", "#out", "#next", "#p-you", "#w-twins", "#next");
  await there("#real-end", "Here's what you'd propose.");
});

for (const width of [320, 345, 768, 1440])
  test(`the AI test page passes axe, fits and stays on the site, at ${width}px`, async ({ page }) => {
    const out: string[] = [];
    page.on("request", (r) => { if (!r.url().startsWith("http://127.0.0.1")) out.push(r.url()); });
    await page.setViewportSize({ width, height: 740 });
    await page.goto("./ai-test/");
    expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(out).toEqual([]);
  });
