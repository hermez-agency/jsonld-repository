import { defineConfig } from "tsdown"

export default defineConfig({
  entry: { index: "src/index.ts", testing: "src/testing/index.ts" },
  format: ["esm"],
  dts: true,
  sourcemap: true,
  clean: true,
  target: "es2022",
  external: ["vitest", "react", "react-dom", "react/jsx-runtime"],
  platform: "browser",
  outputOptions: {
    banner: '"use client";',
  },
})
