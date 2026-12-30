import * as pdfjsLib from "pdfjs-dist";
import * as pdfjsWorkerModule from "pdfjs-dist/build/pdf.worker.mjs";
import { DISABLED_WORKER_SRC, LOG_PREFIX } from "./constants";

// Single-file build: no separate worker file. Run PDF parsing in the main thread.
// pdfjs's fake-worker path reads globalThis.pdfjsWorker?.WorkerMessageHandler
// (see PDFWorker.#mainThreadWorkerMessageHandler in pdf.mjs). Statically import
// the worker module and register it globally so the fake worker resolves without
// trying to import() an external workerSrc URL (which fails in a single-file bundle).
try {
  const anyGlobal = globalThis as any;
  if (!anyGlobal.pdfjsWorker && pdfjsWorkerModule?.WorkerMessageHandler) {
    anyGlobal.pdfjsWorker = pdfjsWorkerModule;
  }
} catch (e) {
  console.error(LOG_PREFIX, "Failed to register pdfjsWorker global", e);
}

// Guard: pdfjs v3 throws if GlobalWorkerOptions.workerSrc is falsy.
// A non-empty dummy keeps the guard happy; the global above powers the fake worker.
const pdfjsAny = pdfjsLib as any;
try {
  const g = pdfjsAny.GlobalWorkerOptions;
  if (g) {
    const prev = g.workerSrc;
    g.workerSrc = prev || DISABLED_WORKER_SRC;
  } else {
    console.warn(
      LOG_PREFIX,
      "GlobalWorkerOptions not found on pdfjsLib",
      Object.keys(pdfjsAny || {}),
    );
  }
} catch (e) {
  console.error(LOG_PREFIX, "Failed to configure GlobalWorkerOptions", e);
}

export { pdfjsLib };
