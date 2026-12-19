"use client";

import { useEffect, useState } from "react";
import { FacilitiesTable } from "@/components/facilities-table";
import { loadTennisFacilities } from "@/lib/client-queries";
import type { FacilityTableRow } from "@/lib/types";

export function FacilitiesPageClient() {
  const [facilities, setFacilities] = useState<FacilityTableRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadTennisFacilities()
      .then((rows) => {
        if (!cancelled) setFacilities(rows);
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setError(
            caught instanceof Error
              ? caught.message
              : "Could not load tennis courts.",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return <p className="text-sm text-error-fg">{error}</p>;
  }
  if (!facilities) {
    return <p className="text-sm text-muted-foreground">Loading tennis courts…</p>;
  }
  return <FacilitiesTable facilities={facilities} />;
}
