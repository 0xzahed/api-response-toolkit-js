import { defineConfig } from "tsup";

export default defineConfig({
  entry: {
    index: "src/index.ts",
    "express-entry": "src/express-entry.ts",
    "fastify-entry": "src/fastify-entry.ts",
  },
  format: ["esm", "cjs"],
  dts: true,
  clean: true,
  sourcemap: true,
  splitting: true,
  platform: "node",
  target: "node20",
  external: ["express", "fastify", "fastify-plugin"],
  treeshake: true,
  minify: false,
  outExtension({ format }) {
    return { js: format === "cjs" ? ".cjs" : ".js" };
  },
});
