import { expect, test } from "@playwright/test";

// What the site serves, from the same build that gets deployed.
test("the front page is the new design", async ({ page }) => {
  await page.goto("./");
  await expect(page).toHaveTitle(/ · ProductFoundry$/);
  await expect(page.locator(".count")).toHaveText("Step 1 of 4: The ask");
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});

test("the first version is still there, whole, at first-version/", async ({ page }) => {
  await page.goto("./first-version/");
  await expect(page).toHaveTitle("ProductFoundry · The first version");
  await expect(page.getByText("Fernwood").first()).toBeVisible();
});
