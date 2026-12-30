import { LOG_PREFIX, PDF_OPEN_TIMEOUT_MS } from "./constants";
import type { OpenPdfState } from "./types";
import { withTimeout } from "./with-timeout";
import { pdfjsLib } from "./worker";

/** Open a PDF on the main thread, handling password callbacks and timeouts. */
export async function openPdf(
  data: ArrayBuffer,
  password: string,
  state: OpenPdfState,
): Promise<any> {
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
      state.passwordFailure = "INCORRECT";
      try {
        task.destroy();
      } catch {
        /* ignore */
      }
      return;
    }
    state.passwordFailure = "MISSING";
    try {
      task.destroy();
    } catch {
      /* ignore */
    }
  };

  // 30s timeout: if pdfjs never resolves (worker/fake-worker setup issue),
  // bail out with a clear error instead of hanging the UI forever.
  return await withTimeout(task.promise as Promise<any>, PDF_OPEN_TIMEOUT_MS, "pdf-open");
}
