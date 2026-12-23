import { defineConfig } from "@playwright/test";

/**
 * End-to-end tests run the production build in a real browser.
 * They use the Chrome already installed on the machine (and on GitHub's runners), so nothing is downloaded.
 * Set E2E_CHANNEL=msedge to use Edge instead.
 */
const PORT = 4173;
const SITE = `http://127.0.0.1:${PORT}/`;
export default defineConfig({
  // One build, two apps: the front page, and the first version kept at first-version/.
  projects: [
    { name: "front page", testDir: "e2e-prototype", use: { baseURL: SITE } },
    { name: "first version", testDir: "e2e", use: { baseURL: `${SITE}first-version/` } },
  ],
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    channel: process.env.E2E_CHANNEL ?? "chrome",
    trace: "retain-on-failure",
  },
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort --host 127.0.0.1`,
    url: SITE,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
