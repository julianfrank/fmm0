import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from "vite-plugin-singlefile"

export default defineConfig({
  plugins: [react(), viteSingleFile({
    removeViteModuleLoader: true,
    inlinePattern: ["**/*.js", "**/*.css", "**/*.svg", "**/*.png"],
    outputFileName: "index.html",
  })],
  build: {
    outDir: '.', // build outputs go to repo root so index.html is directly openable
    force: true,
  },
})
