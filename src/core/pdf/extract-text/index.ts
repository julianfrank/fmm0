import type { ProgressCallback } from "../types";
import { LOG_PREFIX } from "./constants";
import { classifyExtractError } from "./errors";
import { openPdf } from "./open-pdf";
import { readPdfPages } from "./read-pages";
import type { OpenPdfState, PdfTextResult } from "./types";

export type { PdfTextResult } from "./types";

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

  const state: OpenPdfState = { passwordFailure: null };

  try {
    const pdf = await openPdf(data, password, state);
    const pageCount = pdf.numPages || 0;
    const text = await readPdfPages(pdf, file, pageCount, onProgress);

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
    return classifyExtractError(err, state.passwordFailure, password);
  }
}
