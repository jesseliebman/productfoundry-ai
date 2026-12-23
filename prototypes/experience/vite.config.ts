import { resolve } from "node:path";
import { defineConfig } from "vite";

/**
 * The site's front page. `npm run build` runs this first, then adds the first version at first-version/.
 * The alias hands the live app's rules the prototype's scenario. The live app's own scenario is not touched.
 */
export default defineConfig({
  root: import.meta.dirname,
  base: "./",
  resolve: { alias: [{ find: /^\.\.\/data\/scenario$/, replacement: resolve(import.meta.dirname, "scenario.ts") }] },
  build: { outDir: "../../dist", emptyOutDir: true },
});
