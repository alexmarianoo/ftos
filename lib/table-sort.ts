export type SortDirection = "asc" | "desc";

export type SortValue = string | number | boolean | null | undefined;

export function isMissingSortValue(value: SortValue): boolean {
  return value == null || value === "";
}

export function compareSortValues(
  left: SortValue,
  right: SortValue,
  direction: SortDirection,
): number {
  const leftMissing = isMissingSortValue(left);
  const rightMissing = isMissingSortValue(right);
  if (leftMissing && rightMissing) return 0;
  if (leftMissing) return 1;
  if (rightMissing) return -1;

  let result = 0;
  if (typeof left === "number" && typeof right === "number") {
    result = left - right;
  } else if (typeof left === "boolean" && typeof right === "boolean") {
    result = Number(left) - Number(right);
  } else {
    result = String(left).localeCompare(String(right), "en", {
      numeric: true,
      sensitivity: "base",
    });
  }

  return direction === "asc" ? result : -result;
}

export function sortRows<T>(
  rows: T[],
  getValue: (row: T) => SortValue,
  direction: SortDirection,
): T[] {
  return [...rows].sort((left, right) =>
    compareSortValues(getValue(left), getValue(right), direction),
  );
}
