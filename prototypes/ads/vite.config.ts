import { defineConfig } from "vite";

/** The whole site. The old addresses under public/ only send people to the front page. */
export default defineConfig({
  root: import.meta.dirname,
  base: "./",
  // Three pages: the demo, how a real model did at its job, at ai-test/, and a test of your own, at your-test/.
  build: { outDir: "../../dist", emptyOutDir: true, rollupOptions: { input: ["index.html", "ai-test/index.html", "your-test/index.html"].map((f) => `${import.meta.dirname}/${f}`) } },
});
