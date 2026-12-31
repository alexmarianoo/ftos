"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { Field, Input, Select } from "@/components/ui";
import { LISTING_STATUS_LABELS, LISTING_STATUSES } from "@/lib/constants";
import { loadMapData } from "@/lib/client-queries";
import { formatNumber, toNumber } from "@/lib/format";
import type { MapCityLookup, MapFacility, MapListing } from "@/lib/types";

const MapCanvas = dynamic(() => import("@/components/map/map-canvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
      Loading map…
    </div>
  ),
});

function cityKey(stateCode: string | null | undefined, city: string | null | undefined) {
  return `${(stateCode ?? "").trim().toLowerCase()}|${(city ?? "").trim().toLowerCase()}`;
}

function matchesSearch(
  needle: string,
  city: MapCityLookup | undefined,
  fallbackCity: string | null | undefined,
  fallbackState: string | null | undefined,
) {
  if (!needle) return true;
  const haystack = [
    city?.name ?? fallbackCity ?? "",
    city?.state_code ?? fallbackState ?? "",
    city?.state_name ?? "",
    city?.county_name ?? "",
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(needle);
}

export function MapPageClient() {
  const [facilities, setFacilities] = useState<MapFacility[]>([]);
  const [listings, setListings] = useState<MapListing[]>([]);
  const [cities, setCities] = useState<MapCityLookup[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [minHouseholdIncome, setMinHouseholdIncome] = useState("");
  const [maxMonthly, setMaxMonthly] = useState("");
  const [status, setStatus] = useState("");
  const [showFacilities, setShowFacilities] = useState(true);
  const [showListings, setShowListings] = useState(true);

  useEffect(() => {
    let cancelled = false;
    loadMapData()
      .then((data) => {
        if (cancelled) return;
        setFacilities(data.facilities);
        setListings(data.listings);
        setCities(data.cities);
        setLoading(false);
      })
      .catch((caught: unknown) => {
        if (cancelled) return;
        setLoadError(
          caught instanceof Error ? caught.message : "Could not load map data.",
        );
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const citiesByKey = useMemo(() => {
    const map = new Map<string, MapCityLookup>();
    for (const city of cities) {
      map.set(cityKey(city.state_code, city.name), city);
    }
    return map;
  }, [cities]);

  const filteredFacilities = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const min = toNumber(minHouseholdIncome);
    return facilities.filter((item) => {
      const city = citiesByKey.get(cityKey(item.state_code, item.city));
      if (!matchesSearch(needle, city, item.city, item.state_code)) return false;
      if (min != null) {
        const income = toNumber(city?.median_household_income);
        if (income == null || income < min) return false;
      }
      return true;
    });
  }, [citiesByKey, facilities, minHouseholdIncome, query]);

  const filteredListings = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const min = toNumber(minHouseholdIncome);
    const maxPrice = toNumber(maxMonthly);
    return listings.filter((item) => {
      const city = citiesByKey.get(cityKey(item.state_code, item.city));
      if (!matchesSearch(needle, city, item.city, item.state_code)) return false;
      if (min != null) {
        const income = toNumber(city?.median_household_income);
        if (income == null || income < min) return false;
      }
      if (status && item.status !== status) return false;
      if (maxPrice != null) {
        const price = toNumber(item.monthly_price_usd);
        if (price == null || price > maxPrice) return false;
      }
      return true;
    });
  }, [citiesByKey, listings, maxMonthly, minHouseholdIncome, query, status]);

  if (loadError) {
    return <p className="text-sm text-error-fg">{loadError}</p>;
  }
  if (loading) {
    return <PageSkeleton label="Loading map data…" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-end">
        <div className="min-w-[12rem] flex-1">
          <Field label="City, state or county">
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Dallas, FL, Collin…"
            />
          </Field>
        </div>
        <div className="w-full sm:w-60">
          <Field label="Minimum household income (USD)">
            <Input
              type="number"
              min={0}
              value={minHouseholdIncome}
              onChange={(event) => setMinHouseholdIncome(event.target.value)}
              placeholder="35000"
            />
          </Field>
        </div>
        <div className="w-full sm:w-56">
          <Field label="Maximum monthly land price (USD)">
            <Input
              type="number"
              min={0}
              value={maxMonthly}
              onChange={(event) => setMaxMonthly(event.target.value)}
              placeholder="15000"
            />
          </Field>
        </div>
        <div className="w-full sm:w-44">
          <Field label="Land listing status">
            <Select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All</option>
              {LISTING_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {LISTING_STATUS_LABELS[item]}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <label className="flex h-10 items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={showFacilities}
            onChange={(event) => setShowFacilities(event.target.checked)}
          />
          Tennis Courts
        </label>
        <label className="flex h-10 items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={showListings}
            onChange={(event) => setShowListings(event.target.checked)}
          />
          Land Listings
        </label>
        <p className="text-xs text-muted-foreground lg:ml-auto">
          Visible courts: {formatNumber(filteredFacilities.length)} · Visible
          listings: {formatNumber(filteredListings.length)}
        </p>
      </div>

      <div className="h-[78vh] overflow-hidden rounded-[var(--radius-card)] border border-border bg-card">
        <MapCanvas
          facilities={filteredFacilities}
          listings={filteredListings}
          showFacilities={showFacilities}
          showListings={showListings}
        />
      </div>
    </div>
  );
}
