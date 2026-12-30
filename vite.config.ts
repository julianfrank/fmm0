import react from "@vitejs/plugin-react";
import { defineConfig, lazyPlugins } from "vite-plus";
import { viteSingleFile } from "vite-plugin-singlefile";

export default defineConfig({
  staged: {
    "*": "vp check --fix",
  },
  test: {
    include: ["**/*.test.ts"],
    globals: true,
  },
  fmt: {},
  lint: {
    rules: {
      "vite-plus/prefer-vite-plus-imports": "error",
      "vite-plus/vitest-matcher-types": "error",
    },
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    options: { typeAware: true, typeCheck: true },
  },
  root: "src",
  plugins: lazyPlugins(() => [
    react(),
    viteSingleFile({
      removeViteModuleLoader: true,
      inlinePattern: ["**/*.js", "**/*.css", "**/*.svg", "**/*.png", "**/*.woff2", "**/*.woff"],
    }),
  ]),
  build: {
    outDir: "../dist",
    emptyOutDir: true,
  },
});
