import { describe, expect, it } from "vitest";
import {
  peoplePerCourt,
  populationForStates,
  sumCourtCounts,
} from "@/lib/facility-totals";

describe("facility totals", () => {
  it("ignores null court counts and rounds people per court", () => {
    expect(sumCourtCounts([{ court_count: 4 }, { court_count: null }, { court_count: 2 }])).toBe(6);
    expect(peoplePerCourt(1000, 3)).toBe(333);
    expect(peoplePerCourt(1000, 0)).toBeNull();
  });

  it("uses every loaded state when the state filter is All", () => {
    expect(populationForStates({ TX: 10, FL: 5 }, "")).toBe(15);
    expect(populationForStates({ TX: 10, FL: 5 }, "TX")).toBe(10);
  });
});
