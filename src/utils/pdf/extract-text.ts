import * as pdfjsLib from "pdfjs-dist";
import * as pdfjsWorkerModule from "pdfjs-dist/build/pdf.worker.mjs";
import type { ProgressCallback } from "./types";

const LOG_PREFIX = "[PDFImport:extract-text]";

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
    g.workerSrc = prev || "data:application/javascript,/*pdfjs-worker-disabled*/void 0;";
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

export type PdfTextResult =
  | { ok: true; text: string; pageCount: number }
  | { ok: false; error: string; code: "BAD_PASSWORD" | "NO_TEXT" | "INVALID_FILE" | "UNKNOWN" };

function isPasswordError(err: unknown): boolean {
  const e = err as any;
  const name = String(e?.name || "");
  const msg = String(e?.message || "").toLowerCase();
  if (name === "PasswordException") return true;
  if (name === "PasswordResponses") return true;
  if (msg.includes("password")) return true;
  return false;
}

function isPasswordIncorrect(err: unknown): boolean {
  const e = err as any;
  if (e?.code === 2) return true;
  const msg = String(e?.message || "").toLowerCase();
  if (msg.includes("incorrect") || msg.includes("wrong")) return true;
  return false;
}

/**
 * Race a promise against a timeout. If the timeout fires first, reject with
 * a TIMEOUT error so callers can recover instead of hanging forever.
 */
function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`TIMEOUT:${label}`));
    }, ms);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}

export async function extractPdfText(
  file: File,
  password: string,
  onProgress?: ProgressCallback,
): Promise<PdfTextResult> {
  // console.info(LOG_PREFIX, 'start', {
  //   fileName: file?.name,
  //   fileType: file?.type,
  //   fileSize: file?.size,
  //   hasPassword: !!password,
  //   passwordLength: password?.length ?? 0,
  // })

  onProgress?.({
    stage: "reading",
    message: `Reading ${file.name}…`,
    percent: 5,
    metrics: { fileName: file.name, fileSize: file.size },
  });

  let data: ArrayBuffer;
  try {
    data = await file.arrayBuffer();
    // console.info(LOG_PREFIX, 'file read ok', { bytes: data.byteLength })
  } catch (e) {
    console.error(LOG_PREFIX, "file read failed", e);
    return { ok: false, error: "Could not read the PDF file.", code: "INVALID_FILE" };
  }

  onProgress?.({
    stage: "reading_pdf",
    message: password ? "Opening PDF and checking password…" : "Opening PDF…",
    percent: 15,
    metrics: { fileName: file.name, fileSize: file.size },
  });

  let passwordFailure: "INCORRECT" | "MISSING" | null = null;

  const openPdf = async (): Promise<any> => {
    const task = (pdfjsLib as any).getDocument({
      data,
      password: password || undefined,
      disableWorker: true,
      isEvalSupported: false,
      useWorkerFetch: false,
      disableAutoFetch: true,
      disableStream: true,
    });

    // Handle the onPassword callback so wrong/missing passwords don't hang.
    task.onPassword = (updatePassword: (pw: string) => void, reason: number) => {
      console.warn(LOG_PREFIX, "onPassword callback", { reason, hasPassword: !!password });
      // reason 1 = NEED_PASSWORD, 2 = INCORRECT_PASSWORD
      if (reason === 1 && password) {
        updatePassword(password);
        return;
      }
      if (reason === 2) {
        passwordFailure = "INCORRECT";
        try {
          task.destroy();
        } catch {
          /* ignore */
        }
        return;
      }
      passwordFailure = "MISSING";
      try {
        task.destroy();
      } catch {
        /* ignore */
      }
    };

    // 30s timeout: if pdfjs never resolves (worker/fake-worker setup issue),
    // bail out with a clear error instead of hanging the UI forever.
    return await withTimeout(task.promise as Promise<any>, 30000, "pdf-open");
  };

  try {
    const pdf = await openPdf();

    const pageCount = pdf.numPages || 0;

    onProgress?.({
      stage: "extracting_text",
      message: `PDF opened. Reading ${pageCount} page${pageCount === 1 ? "" : "s"}…`,
      percent: 25,
      metrics: { fileName: file.name, fileSize: file.size, pages: pageCount, pagesRead: 0 },
    });

    const chunks: string[] = [];

    for (let i = 1; i <= pageCount; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const strings = (content.items || [])
        .map((item: any) => (typeof item?.str === "string" ? item.str : ""))
        .filter((s: string) => s.trim().length > 0);
      if (strings.length > 0) {
        chunks.push(strings.join(" "));
      }
      const pct = 25 + Math.round((i / Math.max(pageCount, 1)) * 25);
      onProgress?.({
        stage: "extracting_text",
        message: `Reading page ${i} of ${pageCount}…`,
        percent: pct,
        metrics: {
          fileName: file.name,
          fileSize: file.size,
          pages: pageCount,
          pagesRead: i,
          textChars: chunks.join(" ").length,
        },
      });
      if (i % 2 === 0) await new Promise((r) => setTimeout(r, 0));
    }

    try {
      pdf.destroy();
    } catch {
      /* ignore */
    }

    const text = chunks.join("\n").replace(/\s+/g, " ").trim();

    if (text.length < 20) {
      return {
        ok: false,
        error:
          "Could not read text from this PDF. It may be a scanned/image-only PDF. Try a PDF with selectable text.",
        code: "NO_TEXT",
      };
    }

    onProgress?.({
      stage: "extracting_text",
      message: `Extracted text from ${pageCount} page${pageCount === 1 ? "" : "s"}.`,
      percent: 55,
      metrics: {
        fileName: file.name,
        fileSize: file.size,
        pages: pageCount,
        pagesRead: pageCount,
        textChars: text.length,
      },
    });

    return { ok: true, text, pageCount };
  } catch (err: any) {
    const msg = String(err?.message || err || "");

    // Password failures detected via onPassword callback
    if (passwordFailure === "INCORRECT") {
      return { ok: false, error: "Wrong PDF password. Please try again.", code: "BAD_PASSWORD" };
    }
    if (passwordFailure === "MISSING") {
      return {
        ok: false,
        error: "This PDF is password-protected. Please enter the password and try again.",
        code: "BAD_PASSWORD",
      };
    }

    // Password failures thrown as exceptions (PasswordException from pdfjs)
    if (isPasswordError(err)) {
      const incorrect = isPasswordIncorrect(err);
      return {
        ok: false,
        error: incorrect
          ? "Wrong PDF password. Please try again."
          : "This PDF is password-protected. Please enter the correct password.",
        code: "BAD_PASSWORD",
      };
    }

    // Timeout: pdfjs never finished opening the file
    if (msg.startsWith("TIMEOUT:")) {
      return {
        ok: false,
        error: password
          ? "Could not open this PDF - the password may be wrong. Please check it and try again."
          : "Could not open this PDF. It may be corrupted or in an unsupported format.",
        code: "UNKNOWN",
      };
    }

    console.error(LOG_PREFIX, "pdf open/extract failed", {
      name: err?.name,
      message: msg,
      passwordFailure,
    });
    return { ok: false, error: `Could not open PDF: ${msg}`, code: "INVALID_FILE" };
  }
}
