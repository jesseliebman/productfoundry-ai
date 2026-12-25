import { defineConfig } from "@playwright/test";

/**
 * End-to-end tests run the production build in a real browser.
 * They use the Chrome already installed on the machine (and on GitHub's runners), so nothing is downloaded.
 * Set E2E_CHANNEL=msedge to use Edge instead, or E2E_BROWSER=firefox or webkit for one that Playwright installed.
 * Set E2E_BUILT=1 to test the build that is already in dist/.
 */
const other = process.env.E2E_BROWSER as "firefox" | "webkit" | undefined;
const PORT = 4173;
const SITE = `http://127.0.0.1:${PORT}/`;
export default defineConfig({
  // One build, three apps: the front page, and the two earlier versions in their own folders.
  projects: [
    { name: "front page", testDir: "e2e-ads", use: { baseURL: SITE } },
    { name: "second version", testDir: "e2e-prototype", use: { baseURL: `${SITE}second-version/` } },
    { name: "first version", testDir: "e2e", use: { baseURL: `${SITE}first-version/` } },
  ],
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    ...(other ? { browserName: other } : { channel: process.env.E2E_CHANNEL ?? "chrome" }),
    trace: "retain-on-failure",
  },
  webServer: {
    command: `${process.env.E2E_BUILT ? "" : "npm run build && "}npm run preview -- --port ${PORT} --strictPort --host 127.0.0.1`,
    url: SITE,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
