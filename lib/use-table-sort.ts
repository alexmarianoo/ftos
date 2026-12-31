"use client";

import { useState } from "react";
import type { SortDirection } from "@/lib/table-sort";

export function useTableSort<K extends string>(
  initialKey: K | null = null,
  initialDirection: SortDirection = "asc",
) {
  const [sortKey, setSortKey] = useState<K | null>(initialKey);
  const [direction, setDirection] = useState<SortDirection>(initialDirection);

  function toggleSort(column: string) {
    const nextKey = column as K;
    if (sortKey === nextKey) {
      setDirection((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(nextKey);
    setDirection("asc");
  }

  return { sortKey, direction, toggleSort };
}
