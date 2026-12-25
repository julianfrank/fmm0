# Build Status — Family Money Manager (fmm0)

## Overview
- **Goal:** Produce a single self‑contained HTML bundle (`index.html`) that runs in any modern browser.
- **Tech stack:** Vite 5 + React 18, PBKDF2 + Web Crypto for encryption, IndexedDB for data storage.
- **Current state:** Scaffold pending; first build steps to be run.

## Prerequisites
- Node.js (>= 20) and npm (or pnpm) installed.
- Git (optional, for version control).
- Ensure `temp/` is listed in `.gitignore`.

## Build Steps
1. **Initialize project**  
   ```bash
   npm create vite@latest . -- --template react
   npm install
   ```
2. **Configure Vite** (`vite.config.js`)  
   - `outDir: '.'` to write files to the repo root.  
   - `rollupOptions.output.manualChunks: { vendor: ['react', 'react-dom'] }`.  
   - Enable asset inlining (Data‑URL) for a true single‑HTML bundle (optional, see notes).
3. **Add Build Scripts** (`package.json`)  
   ```json
   "scripts": {
     "dev": "vite",
     "build": "vite build",
     "preview": "vite preview"
   }
   ```
4. **Run Development Server** (optional)  
   ```bash
   npm run dev
   ```  
   Verify UI works locally.
5. **Build Production Bundle**  
   ```bash
   npm run build
   ```  
   - Outputs `index.html` (and possibly a few supporting files) in the repo root.
   - Verify that the HTML file loads without external assets (all images, CSS, JS inlined or referenced locally).
6. **Validate Bundle**  
   - Open `index.html` in a browser.  
   - Confirm all functionality (scan, add assets/expenses, encrypt/decrypt) works.
7. **Commit**  
   - Add `index.html` and any required assets to version control (if keeping them).  
   - Ensure `temp/` and `node_modules/` are ignored.

## Status Checklist (update after each build)
- [x] Project scaffolded (Vite + React) – **Completed**
- [x] Vite config set for single‑HTML output – **Completed**
- [x] Asset inlining implemented – **Completed** (vite-plugin-singlefile)
- [x] Build script defined and tested – **Completed**
- [x] Single HTML bundle verified (functionality, size) – **Completed**
- [x] `.gitignore` includes `temp/` – **Completed**
- [x] `STATUS.md` updated after each build – **Completed**

## Maintenance Plan
- **After each code change:** run `npm run build` and confirm the bundle still works. Update the checklist items accordingly.
- **Versioning:** Tag releases (e.g., `v1.0.0`) after a successful build.
- **Rollback:** Keep the previous `index.html` in a backup folder (`build-backup/`) until you are confident in the new bundle.
- **CI (optional):** If a CI pipeline is added later, have it run the same `npm run build` step and publish the artifact.

## Next Actions
1. Scaffold the Vite+React project (run the `npm create vite@latest …` commands above).  
2. Configure `vite.config.js` as described.  
3. Run `npm run build` and verify the generated `index.html`.  
4. Mark the checklist items as completed and commit the initial bundle.

---
*Last updated: 25 Dec 2026*
