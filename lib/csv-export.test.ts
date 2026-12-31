import { describe, expect, it } from "vitest";
import { csvFilename, toCsv } from "@/lib/csv-export";

describe("csv export", () => {
  it("writes a BOM, quoted fields, and empty unknowns", () => {
    const csv = toCsv(
      ["Name", "Courts"],
      [
        ['Club "A"', 4],
        ["Unknown", null],
      ],
    );
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"Club ""A""","4"');
    expect(csv).toContain('"Unknown",""');
    expect(csv).not.toContain('"Unknown","0"');
  });

  it("names the file with the local date", () => {
    expect(csvFilename("markets", new Date(2026, 11, 31))).toBe(
      "markets-2026-12-31.csv",
    );
  });
});
