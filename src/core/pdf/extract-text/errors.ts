import { LOG_PREFIX } from "./constants";
import type { PasswordFailure, PdfTextResult } from "./types";

export function isPasswordError(err: unknown): boolean {
  const e = err as any;
  const name = String(e?.name || "");
  const msg = String(e?.message || "").toLowerCase();
  if (name === "PasswordException") return true;
  if (name === "PasswordResponses") return true;
  if (msg.includes("password")) return true;
  return false;
}

export function isPasswordIncorrect(err: unknown): boolean {
  const e = err as any;
  if (e?.code === 2) return true;
  const msg = String(e?.message || "").toLowerCase();
  if (msg.includes("incorrect") || msg.includes("wrong")) return true;
  return false;
}

/** Translate a pdfjs open/extract failure into a user-facing result. */
export function classifyExtractError(
  err: any,
  passwordFailure: PasswordFailure,
  password: string,
): PdfTextResult {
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
