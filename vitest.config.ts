import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    exclude: ["test/dist-smoke.mjs", "node_modules", "dist"],
    coverage: {
      include: ["src"],
      exclude: ["src/**/*.d.ts"],
    },
  },
});
