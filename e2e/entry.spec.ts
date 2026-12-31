import { expect, test } from "@playwright/test";

// What the site serves, from the same build that gets deployed.
test("the front page is the ads demo", async ({ page }) => {
  await page.goto("./");
  await expect(page).toHaveTitle("The sheet · ProductFoundry: Find out which ad words work");
  await expect(page.locator(".top")).toContainText("Find out which ad words work");
  await expect(page.locator(".count")).toHaveText("Step 1 of 4: The sheet");
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});

for (const old of ["second-version/", "second-version/#problem", "first-version/", "#problem", "#ask?x=1"])
  test(`an old link opens the one version there is: ${old}`, async ({ page }) => {
    await page.goto(`./${old}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("What does our best ad say?");
    expect(new URL(page.url()).pathname).toBe("/");
  });

/** What a reader that doesn't run scripts gets, such as a search engine or an AI tool. */
for (const [path, heading, words] of [
  ["./", "ProductFoundry", "The company and data are made up, and the AI in the demo is simulated."],
  ["./ai-test/", "Can a real AI read the ads?", "50 made-up ads is a small test"],
  ["./your-test/", "Did your new ad win, or was it luck?", "Nothing you type is sent or saved."],
] as const)
  test(`says what it is without JavaScript: ${heading}`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 740 } }), page = await context.newPage();
    await page.goto(new URL(path, baseURL).href);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await expect(page.getByRole("main")).toContainText(words);
    expect((await page.locator("body").boundingBox())!.width).toBeLessThanOrEqual(320);
    await context.close();
  });
for (const path of ["./", "./ai-test/", "./your-test/"])
  test(`the app takes the place of its description: ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("main")).toHaveCount(1);
    await expect(page.locator(".words")).toHaveCount(0);
  });
