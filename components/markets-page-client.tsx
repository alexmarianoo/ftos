"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MarketsTable } from "@/components/markets-table";
import { PageSkeleton } from "@/components/page-skeleton";
import { Badge } from "@/components/ui";
import { hasApprovedAccess, NOT_APPROVED_MESSAGE } from "@/lib/approved-access";
import {
  loadMarkets,
  loadScoreCourtSettings,
  loadUstaSchoolFacilities,
  type UstaSchoolFacility,
} from "@/lib/client-queries";
import { loadMappedCompetitorCountsByCity } from "@/lib/ci/client-queries";
import { invalidateQueryCache } from "@/lib/query-cache";
import { createClient } from "@/lib/supabase/client";
import type { MarketRow } from "@/lib/types";

function courtSourceLabel(includeOsmCourts: boolean | null) {
  if (includeOsmCourts == null) return "Court source unavailable";
  return includeOsmCourts ? "USTA + OSM (deduplicated)" : "USTA only";
}

export function MarketsPageClient() {
  const router = useRouter();
  const [markets, setMarkets] = useState<MarketRow[] | null>(null);
  const [schoolFacilities, setSchoolFacilities] = useState<UstaSchoolFacility[]>(
    [],
  );
  const [includeOsmCourts, setIncludeOsmCourts] = useState<boolean | null>(null);
  const [includeSchoolCourts, setIncludeSchoolCourts] = useState<boolean | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [toggleError, setToggleError] = useState<string | null>(null);
  const [recalculating, setRecalculating] = useState(false);
  const [mappedCompetitorsByCity, setMappedCompetitorsByCity] = useState<
    Record<string, number>
  >({});

  async function refreshMarkets() {
    invalidateQueryCache("markets");
    invalidateQueryCache("usta-school-facilities");
    const [rows, settings, schools, mapped] = await Promise.all([
      loadMarkets(),
      loadScoreCourtSettings(),
      loadUstaSchoolFacilities(),
      loadMappedCompetitorCountsByCity(),
    ]);
    setMarkets(rows);
    setSchoolFacilities(schools);
    setIncludeOsmCourts(settings?.include_osm_courts ?? null);
    setIncludeSchoolCourts(settings?.include_school_courts ?? null);
    setMappedCompetitorsByCity(mapped);
  }

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      loadMarkets(),
      loadScoreCourtSettings(),
      loadUstaSchoolFacilities(),
      loadMappedCompetitorCountsByCity(),
    ])
      .then(([rows, settings, schools, mapped]) => {
        if (cancelled) return;
        setMarkets(rows);
        setSchoolFacilities(schools);
        setIncludeOsmCourts(settings?.include_osm_courts ?? null);
        setIncludeSchoolCourts(settings?.include_school_courts ?? null);
        setMappedCompetitorsByCity(mapped);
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

  async function setSchoolCourts(nextValue: boolean) {
    if (recalculating || includeSchoolCourts == null) return;
    setToggleError(null);
    setRecalculating(true);
    const previous = includeSchoolCourts;
    setIncludeSchoolCourts(nextValue);

    try {
      const supabase = createClient();
      const { data: claimsData, error: claimsError } =
        await supabase.auth.getClaims();
      if (claimsError || !claimsData?.claims) {
        throw new Error("Your session expired. Sign in again.");
      }
      if (!(await hasApprovedAccess(supabase))) {
        throw new Error(NOT_APPROVED_MESSAGE);
      }

      const { error: updateError } = await supabase
        .from("score_settings")
        .update({
          include_school_courts: nextValue,
          updated_at: new Date().toISOString(),
        })
        .eq("id", 1);
      if (updateError) throw updateError;

      const { error: rpcError } = await supabase.rpc("recalculate_market_scores");
      if (rpcError) throw rpcError;

      await refreshMarkets();
      router.refresh();
    } catch (caught) {
      setIncludeSchoolCourts(previous);
      setToggleError(
        caught instanceof Error
          ? caught.message
          : "Could not update school courts.",
      );
    } finally {
      setRecalculating(false);
    }
  }

  if (error) {
    return <p className="text-sm text-error-fg">{error}</p>;
  }
  if (!markets) {
    return <PageSkeleton label="Loading markets…" />;
  }

  const schoolOn = includeSchoolCourts === true;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={includeOsmCourts ? "info" : "neutral"}>
              {courtSourceLabel(includeOsmCourts)}
            </Badge>
            <Badge tone={schoolOn ? "info" : "neutral"}>
              {includeSchoolCourts == null
                ? "School courts unavailable"
                : schoolOn
                  ? "School courts included"
                  : "School courts excluded"}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Court counts and opportunity scores use this source.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={schoolOn}
          aria-label="Include school courts"
          disabled={recalculating || includeSchoolCourts == null}
          onClick={() => {
            void setSchoolCourts(!schoolOn);
          }}
          className="inline-flex items-center gap-2 rounded-[var(--radius-control)] px-2 py-1.5 text-sm text-foreground transition-colors duration-150 hover:bg-accent disabled:opacity-60"
        >
          <span
            aria-hidden="true"
            className={`relative h-5 w-9 shrink-0 rounded-full border border-input transition-colors duration-150 ${
              schoolOn ? "bg-primary" : "bg-muted"
            }`}
          >
            <span
              className={`absolute top-0.5 h-3.5 w-3.5 rounded-full bg-card transition-[left] duration-150 ${
                schoolOn ? "left-[18px]" : "left-0.5"
              }`}
            />
          </span>
          Include school courts
        </button>
      </div>

      {recalculating ? (
        <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
          Recalculating scores…
        </p>
      ) : null}
      {toggleError ? (
        <p className="text-sm text-error-fg" role="alert">
          {toggleError}
        </p>
      ) : null}

      <MarketsTable
        markets={markets}
        schoolFacilities={schoolFacilities}
        mappedCompetitorsByCity={mappedCompetitorsByCity}
      />
    </div>
  );
}
