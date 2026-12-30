# PDF text extraction (`src/utils/pdf/extract-text/`)

`src/utils/pdf/extract-text.ts` is a two-line barrel re-exporting `extractPdfText` and `PdfTextResult`, so `src/utils/pdf/index.ts` keeps importing `./extract-text` unchanged.

| File              | Responsibility                                                                                                                                                 |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `constants.ts`    | `LOG_PREFIX`, `PDF_OPEN_TIMEOUT_MS`, dummy `workerSrc`                                                                                                         |
| `types.ts`        | `PdfTextResult`, `PasswordFailure`, `OpenPdfState`                                                                                                             |
| `worker.ts`       | Registers `globalThis.pdfjsWorker` and `GlobalWorkerOptions.workerSrc` for the single-file build; exports `pdfjsLib` so setup always runs before `getDocument` |
| `with-timeout.ts` | Promise timeout racing (`TIMEOUT:<label>`)                                                                                                                     |
| `errors.ts`       | Pure password/timeout detection and `classifyExtractError` mapping                                                                                             |
| `open-pdf.ts`     | `getDocument` options, `onPassword` callback, open timeout                                                                                                     |
| `read-pages.ts`   | Page loop, text chunking, per-page progress, `pdf.destroy()`                                                                                                   |
| `index.ts`        | `extractPdfText` orchestrator: file read → open → pages → `NO_TEXT`/success                                                                                    |

## Extending extraction

- **Change pdfjs setup:** edit `worker.ts` only; it is imported by `open-pdf.ts`, so the global fake worker is registered before any document is opened.
- **Add an error code:** extend `PdfTextResult` in `types.ts` and add its branch in `classifyExtractError` in `errors.ts` (pure and easy to unit test).
- **Tune progress reporting:** all `onProgress` payloads live in `index.ts` (reading/opening/done) and `read-pages.ts` (per-page).
