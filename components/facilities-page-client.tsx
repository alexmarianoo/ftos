"use client";

import { useEffect, useState } from "react";
import { FacilitiesTable } from "@/components/facilities-table";
import { PageSkeleton } from "@/components/page-skeleton";
import {
  loadCityPopulationByState,
  loadTennisFacilities,
} from "@/lib/client-queries";
import type { FacilityTableRow } from "@/lib/types";

export function FacilitiesPageClient() {
  const [facilities, setFacilities] = useState<FacilityTableRow[] | null>(null);
  const [populationByState, setPopulationByState] = useState<Record<
    string,
    number
  > | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadTennisFacilities(), loadCityPopulationByState()])
      .then(([rows, populations]) => {
        if (cancelled) return;
        setFacilities(rows);
        setPopulationByState(populations);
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
  if (!facilities || !populationByState) {
    return <PageSkeleton label="Loading tennis courts…" />;
  }
  return (
    <FacilitiesTable
      facilities={facilities}
      populationByState={populationByState}
    />
  );
}
