export type PdfTextResult =
  | { ok: true; text: string; pageCount: number }
  | { ok: false; error: string; code: "BAD_PASSWORD" | "NO_TEXT" | "INVALID_FILE" | "UNKNOWN" };

export type PasswordFailure = "INCORRECT" | "MISSING" | null;

export interface OpenPdfState {
  passwordFailure: PasswordFailure;
}
