import { toNumber } from "@/lib/format";

export const SEARCH_POPULATION_HINT =
  "Population can't be scoped to a text search.";

export function sumCourtCounts(
  rows: Array<{ court_count: number | null }>,
): number {
  return rows.reduce((total, row) => total + (toNumber(row.court_count) ?? 0), 0);
}

export function populationForStates(
  populationByState: Record<string, number>,
  state: string,
): number {
  if (state) return populationByState[state] ?? 0;
  return Object.values(populationByState).reduce((total, value) => total + value, 0);
}

export function peoplePerCourt(
  population: number,
  courts: number,
): number | null {
  if (courts === 0) return null;
  return Math.round(population / courts);
}
