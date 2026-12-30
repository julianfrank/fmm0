// src/utils/exportFileName.ts
// Generates a download filename for an exported JSON file:
//
//   <profileName>-<YYYY-MMM-DD-HH-MM>.fmm0.json
//
// - profileName: data.profile?.name ?? "profile" (sanitized: illegal Windows filename
//   characters and whitespace become single dashes, leading/trailing dashes trimmed)
// - Time is local, 24-hour, zero-padded day/hour/minute, MMM = short month (Dec)
export const MONTH_ABBREVIATIONS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function exportFileName(profileName: string | null | undefined): string {
  let safe = (profileName ?? "").trim() || "profile";
  safe = safe
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!safe) safe = "profile";
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const month = MONTH_ABBREVIATIONS[now.getMonth()];
  return `${safe}-${now.getFullYear()}-${month}-${pad(now.getDate())}-${pad(now.getHours())}-${pad(now.getMinutes())}.fmm0.json`;
}
