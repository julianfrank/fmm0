import type { ProgressCallback } from "../types";

/** Iterate PDF pages, collect selectable text, and report progress. */
export async function readPdfPages(
  pdf: any,
  file: File,
  pageCount: number,
  onProgress?: ProgressCallback,
): Promise<string> {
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

  return chunks.join("\n").replace(/\s+/g, " ").trim();
}
