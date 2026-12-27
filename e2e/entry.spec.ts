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
