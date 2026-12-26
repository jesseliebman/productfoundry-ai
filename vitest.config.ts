import { defineConfig } from "vitest/config";

/** Unit tests only. The site is built from prototypes/ads/vite.config.ts. */
export default defineConfig({ test: { include: ["tests/**/*.test.ts"], environment: "node" } });
