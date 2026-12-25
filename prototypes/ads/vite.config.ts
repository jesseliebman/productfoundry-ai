import { defineConfig } from "vite";

/** The site's front page. `npm run build` runs this first, then adds the two earlier versions in their own folders. */
export default defineConfig({
  root: import.meta.dirname,
  base: "./",
  // Two pages: the demo, and how a real model did at its job, at ai-test/.
  build: { outDir: "../../dist", emptyOutDir: true, rollupOptions: { input: ["index.html", "ai-test/index.html"].map((f) => `${import.meta.dirname}/${f}`) } },
});
