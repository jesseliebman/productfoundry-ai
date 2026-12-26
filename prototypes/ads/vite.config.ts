import { defineConfig } from "vite";

/** The whole site. The old addresses under public/ only send people to the front page. */
export default defineConfig({
  root: import.meta.dirname,
  base: "./",
  // Two pages: the demo, and how a real model did at its job, at ai-test/.
  build: { outDir: "../../dist", emptyOutDir: true, rollupOptions: { input: ["index.html", "ai-test/index.html"].map((f) => `${import.meta.dirname}/${f}`) } },
});
