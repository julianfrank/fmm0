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
    overrides: [
      {
        files: ["src/ui/**/*.{ts,tsx}"],
        rules: {
          "no-restricted-imports": [
            "error",
            {
              patterns: [
                {
                  group: [
                    "**/core/ai",
                    "**/core/ai/**",
                    "**/core/coach",
                    "**/core/coach/**",
                    "**/core/exportFileName",
                    "**/core/format",
                    "**/core/kanaku-brain",
                    "**/core/kanaku-brain/**",
                    "**/core/members",
                    "**/core/networth",
                    "**/core/pdf",
                    "**/core/pdf/**",
                    "**/core/pdf-import",
                    "**/core/schema",
                    "**/core/storage",
                  ],
                  message:
                    "UI may import only core/controller and core/types (deep-module seam; see docs/adr/0001-ui-core-split.md).",
                },
              ],
            },
          ],
        },
      },
    ],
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
