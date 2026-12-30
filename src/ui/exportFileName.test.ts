import { describe, it, expect } from "vite-plus/test";
import { exportFileName } from "./exportFileName";

describe("exportFileName", () => {
  it("generates a filename with profile name and YYYY-MMM-DD-HH-MM format", () => {
    const name = exportFileName("Alex");
    expect(name).toMatch(/^[A-Za-z0-9_-]+-\d{4}-[A-Z][a-z]{2}-\d{2}-\d{2}-\d{2}\.fmm0\.json$/);
  });

  it("falls back to 'profile' when name is null", () => {
    expect(exportFileName(null)).toMatch(
      /^profile-\d{4}-[A-Z][a-z]{2}-\d{2}-\d{2}-\d{2}\.fmm0\.json$/,
    );
  });

  it("falls back to 'profile' when name is empty string", () => {
    expect(exportFileName("")).toMatch(/^profile-/);
  });

  it("falls back to 'profile' when name is only whitespace", () => {
    expect(exportFileName("  ")).toMatch(/^profile-/);
  });

  it('sanitizes illegal Windows characters (\\ / : * ? " < > |)', () => {
    const name = exportFileName("Bad/Name: *?");
    expect(name).not.toMatch(/[\\/:*?"<>|]/);
  });

  it("handles profile name with spaces and collapses them to single dash", () => {
    const name = exportFileName("First  Last");
    expect(name).not.toMatch(/\s/); // no raw whitespace
    expect(name).toMatch(/^[A-Za-z0-9_-]+-[A-Z][a-z]{2}/);
  });
});
