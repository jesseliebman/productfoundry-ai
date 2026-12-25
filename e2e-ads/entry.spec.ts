import { expect, test } from "@playwright/test";

// What the site serves, from the same build that gets deployed.
test("the front page is the ads demo", async ({ page }) => {
  await page.goto("./");
  await expect(page).toHaveTitle("The sheet · ProductFoundry: Find out which ad words work");
  await expect(page.locator(".top")).toContainText("Find out which ad words work");
  await expect(page.locator(".count")).toHaveText("Step 1 of 5: The sheet");
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});

test("the second version is still there, whole, at second-version/", async ({ page }) => {
  await page.goto("./second-version/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Why do people quit setup?");
});

test("a link shared when the second version was the front page still opens it", async ({ page }) => {
  await page.goto("./#problem");
  await expect(page).toHaveURL(/\/second-version\/#/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Why do people quit setup?");
});

test("the first version is still there, whole, at first-version/", async ({ page }) => {
  await page.goto("./first-version/");
  await expect(page).toHaveTitle("ProductFoundry · The first version");
  await expect(page.getByText("Fernwood").first()).toBeVisible();
});
