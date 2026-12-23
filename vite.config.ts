import { defineConfig } from "vitest/config";

/**
 * The first version, kept working at first-version/ inside the site. The site's front page is built first,
 * from prototypes/experience/vite.config.ts. Unit tests for both read this file.
 */
// base "./" keeps the build portable (GitHub Pages project site or any static host).
export default defineConfig({
  base: "./",
  build: { outDir: "dist/first-version", sourcemap: false },
  test: { include: ["tests/**/*.test.ts"], environment: "node" },
});
