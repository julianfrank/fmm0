import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from "vite-plugin-singlefile"

export default defineConfig({
  root: 'src',
  plugins: [react(), viteSingleFile({
    removeViteModuleLoader: true,
    inlinePattern: ["**/*.js", "**/*.css", "**/*.svg", "**/*.png"],
  })],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
})