export const LOG_PREFIX = "[PDFImport:extract-text]";
export const PDF_OPEN_TIMEOUT_MS = 30000;

// Non-empty dummy keeps pdfjs v3's GlobalWorkerOptions.workerSrc guard happy;
// the global fake worker powers parsing without an external worker file.
export const DISABLED_WORKER_SRC = "data:application/javascript,/*pdfjs-worker-disabled*/void 0;";
