import base from "./playwright.config";
import { defineConfig } from "@playwright/test";

/** Same browser setup as the live app's tests, pointed at the separately built prototype. */
const PORT = 4174;
export default defineConfig({
  ...base,
  testDir: "e2e-prototype",
  use: { ...base.use, baseURL: `http://127.0.0.1:${PORT}` },
  webServer: {
    command: `npm run prototype:build && npx vite preview --config prototypes/experience/vite.config.ts --port ${PORT} --strictPort --host 127.0.0.1`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
