import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig, lazyPlugins } from "vite-plus";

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
    ignorePatterns: ["dist/**", "node_modules/**", ".vite/**", "temp/**"],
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
  base: "./",
  plugins: lazyPlugins(() => [
    react(),
    VitePWA({
      registerType: "prompt",
      injectRegister: "auto",
      includeAssets: ["icons/fmm-icon.svg", "icons/fmm-maskable.svg"],
      manifest: {
        name: "Family Money Manager",
        short_name: "FMM",
        description:
          "A private, offline-first money tracker for teens and families. Track assets, expenses, and net worth on your device.",
        start_url: "./",
        scope: "./",
        display: "standalone",
        orientation: "any",
        background_color: "#f3f2ee",
        theme_color: "#d9ad42",
        icons: [
          {
            src: "./icons/icon-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "./icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "./icons/icon-512-maskable.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2,woff,json}"],
        navigateFallback: "index.html",
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
      devOptions: {
        enabled: false,
      },
    }),
  ]),
  build: {
    outDir: "../dist",
    emptyOutDir: true,
  },
});
