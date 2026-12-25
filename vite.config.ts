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
    outDir: '.', // write to repo root
  },
})
