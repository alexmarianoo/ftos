"use client";

import { useEffect, useState } from "react";
import { MarketsTable } from "@/components/markets-table";
import { Badge } from "@/components/ui";
import { loadIncludeOsmCourts, loadMarkets } from "@/lib/client-queries";
import type { MarketRow } from "@/lib/types";

function courtSourceLabel(includeOsmCourts: boolean | null) {
  if (includeOsmCourts == null) return "Court source unavailable";
  return includeOsmCourts ? "USTA + OSM (deduplicated)" : "USTA only";
}

export function MarketsPageClient() {
  const [markets, setMarkets] = useState<MarketRow[] | null>(null);
  const [includeOsmCourts, setIncludeOsmCourts] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadMarkets(), loadIncludeOsmCourts()])
      .then(([rows, includeOsm]) => {
        if (cancelled) return;
        setMarkets(rows);
        setIncludeOsmCourts(includeOsm);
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

  if (error) {
    return <p className="text-sm text-error-fg">{error}</p>;
  }
  if (!markets) {
    return <p className="text-sm text-muted-foreground">Loading markets…</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={includeOsmCourts ? "info" : "neutral"}>
          {courtSourceLabel(includeOsmCourts)}
        </Badge>
        <p className="text-sm text-muted-foreground">
          Court counts and opportunity scores use this source.
        </p>
      </div>
      <MarketsTable markets={markets} />
    </div>
  );
}
