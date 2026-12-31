import { describe, expect, it } from "vitest";
import { compareSortValues, sortRows } from "@/lib/table-sort";

describe("table sort", () => {
  it("keeps nulls last in both directions", () => {
    expect(compareSortValues(null, 2, "asc")).toBe(1);
    expect(compareSortValues(2, null, "asc")).toBe(-1);
    expect(compareSortValues(null, 2, "desc")).toBe(1);
    expect(compareSortValues(2, null, "desc")).toBe(-1);
  });

  it("sorts the full list before any page slice", () => {
    const rows = [
      { name: "B", score: 1 },
      { name: "A", score: null },
      { name: "C", score: 3 },
    ];
    expect(sortRows(rows, (row) => row.score, "desc").map((row) => row.name)).toEqual([
      "C",
      "B",
      "A",
    ]);
  });
});
