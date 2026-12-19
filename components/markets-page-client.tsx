"use client";

import { useEffect, useState } from "react";
import { MarketsTable } from "@/components/markets-table";
import { loadMarkets } from "@/lib/client-queries";
import type { MarketRow } from "@/lib/types";

export function MarketsPageClient() {
  const [markets, setMarkets] = useState<MarketRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadMarkets()
      .then((rows) => {
        if (!cancelled) setMarkets(rows);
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
  return <MarketsTable markets={markets} />;
}
