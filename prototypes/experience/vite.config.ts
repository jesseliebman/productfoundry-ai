import { resolve } from "node:path";
import { defineConfig } from "vite";

/**
 * The second version, kept working at second-version/ inside the site.
 * The alias hands the live app's rules the prototype's scenario. The live app's own scenario is not touched.
 */
export default defineConfig({
  root: import.meta.dirname,
  base: "./",
  resolve: { alias: [{ find: /^\.\.\/data\/scenario$/, replacement: resolve(import.meta.dirname, "scenario.ts") }] },
  build: { outDir: "../../dist/second-version", emptyOutDir: true },
});
