"use client";

import { useEffect, useState } from "react";
import { MarketsTable } from "@/components/markets-table";
import { PageSkeleton } from "@/components/page-skeleton";
import { PageHeader } from "@/components/ui";
import { loadMarkets, loadScoreCourtSettings } from "@/lib/client-queries";
import type { MarketRow } from "@/lib/types";

export function MarketsPageClient() {
  const [markets, setMarkets] = useState<MarketRow[] | null>(null);
  const [includeOsmCourts, setIncludeOsmCourts] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadMarkets(), loadScoreCourtSettings()])
      .then(([rows, settings]) => {
        if (cancelled) return;
        setMarkets(rows);
        setIncludeOsmCourts(settings?.include_osm_courts ?? null);
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setError(
            caught instanceof Error ? caught.message : "Could not load markets.",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Markets"
        description="City ranking with population, income, court supply, people per court, and opportunity score."
      />

      {error ? <p className="text-sm text-error-fg">{error}</p> : null}
      {!error && !markets ? <PageSkeleton label="Loading markets…" /> : null}
      {markets ? (
        <MarketsTable markets={markets} includeOsmCourts={includeOsmCourts} />
      ) : null}
    </div>
  );
}
