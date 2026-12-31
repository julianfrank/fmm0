import { analyzePDFStatement } from "../pdf-import";
import type { AnalyzeResult, ImportProgress } from "./types";
import type { ControllerStore } from "./store";

export function createImportExportActions(store: ControllerStore) {
  return {
    /**
     * Analyze a PDF statement with AI. Throws when no AI provider is
     * configured or the vault is not ready — the caller shows the message.
     */
    analyzeStatement(params: {
      file: File;
      password: string;
      onProgress?: (p: ImportProgress) => void;
    }): Promise<AnalyzeResult> {
      const snapshot = store.getSnapshot();
      if (!snapshot.data) throw new Error("Unlock your vault first.");
      if (!snapshot.aiConfigured)
        throw new Error("AI is unverified. Test an AI provider in Settings first.");

      return analyzePDFStatement({
        file: params.file,
        password: params.password,
        data: snapshot.data,
        onProgress: params.onProgress,
      });
    },

    /** Build the encrypted export payload for the current data. */
    buildExport(): Promise<Record<string, unknown>> {
      const data = store.getData();
      if (!data) throw new Error("There is no data to export.");
      return store.deps.storage.buildExportPayload(data);
    },
  };
}
