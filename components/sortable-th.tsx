"use client";

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { Th } from "@/components/ui";
import type { SortDirection } from "@/lib/table-sort";

export function SortableTh({
  label,
  column,
  sortKey,
  direction,
  onSort,
  numeric = false,
}: {
  label: string;
  column: string;
  sortKey: string | null;
  direction: SortDirection;
  onSort: (column: string) => void;
  numeric?: boolean;
}) {
  const active = sortKey === column;
  const ariaSort = active
    ? direction === "asc"
      ? "ascending"
      : "descending"
    : "none";

  return (
    <Th numeric={numeric} aria-sort={ariaSort}>
      <button
        type="button"
        onClick={() => onSort(column)}
        className={`inline-flex items-center gap-1 rounded-[var(--radius-badge)] text-xs font-medium text-muted-foreground hover:text-foreground ${
          numeric ? "ml-auto" : ""
        }`}
      >
        {label}
        {active ? (
          direction === "asc" ? (
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          )
        ) : (
          <ArrowUpDown className="h-3.5 w-3.5 opacity-50" aria-hidden="true" />
        )}
        <span className="sr-only">
          {active
            ? `Sorted ${direction === "asc" ? "ascending" : "descending"}`
            : "Sort"}
        </span>
      </button>
    </Th>
  );
}
