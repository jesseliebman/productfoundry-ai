import { defineConfig } from "vite";

/** The site's front page. `npm run build` runs this first, then adds the two earlier versions in their own folders. */
export default defineConfig({
  root: import.meta.dirname,
  base: "./",
  build: { outDir: "../../dist", emptyOutDir: true },
});
