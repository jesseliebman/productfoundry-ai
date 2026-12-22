import { defineConfig } from "vite";

/** Built separately on purpose: `npm run build` (what the live site deploys) never includes the prototype. */
export default defineConfig({ root: import.meta.dirname, base: "./", build: { outDir: "../../dist-prototype", emptyOutDir: true } });
