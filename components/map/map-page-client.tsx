"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { Button, Field, Input, Select } from "@/components/ui";
import {
  LISTING_STATUS_LABELS,
  LISTING_STATUSES,
  US_STATES,
} from "@/lib/constants";
import { loadMapData } from "@/lib/client-queries";
import { mapFacilities } from "@/lib/ci/analyze";
import { loadCiSnapshot } from "@/lib/ci/client-queries";
import { CI_CATEGORY_FILTERS, type CiCategoryFilter } from "@/lib/ci/types";
import { formatNumber, toNumber } from "@/lib/format";
import type { MapCity, MapFacility, MapListing } from "@/lib/types";

type CourtSourceFilter = "all" | "usta" | "osm";

const MapCanvas = dynamic(() => import("@/components/map/map-canvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
      Loading map…
    </div>
  ),
});

export function MapPageClient() {
  const [facilities, setFacilities] = useState<MapFacility[]>([]);
  const [listings, setListings] = useState<MapListing[]>([]);
  const [cities, setCities] = useState<MapCity[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [minIncome, setMinIncome] = useState("");
  const [facilitySource, setFacilitySource] = useState<CourtSourceFilter>("all");
  const [maxMonthly, setMaxMonthly] = useState("");
  const [status, setStatus] = useState("");
  const [showFacilities, setShowFacilities] = useState(true);
  const [showListings, setShowListings] = useState(true);
  const [showCities, setShowCities] = useState(true);
  const [jumpTarget, setJumpTarget] = useState<"us" | "dfw" | "texas" | null>(
    null,
  );
  const [showCi, setShowCi] = useState(false);
  const [ciRadius, setCiRadius] = useState(3);
  const [ciCategory, setCiCategory] = useState<CiCategoryFilter | "">("");
  const [ciAnchorId, setCiAnchorId] = useState("");
  const [ciFacilities, setCiFacilities] = useState<ReturnType<typeof mapFacilities>>([]);
  const [unmappedCiCount, setUnmappedCiCount] = useState(0);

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

    loadCiSnapshot()
      .then((snapshot) => {
        if (cancelled) return;
        const mapped = mapFacilities(snapshot);
        setCiFacilities(mapped);
        setUnmappedCiCount(mapped.filter((item) => !item.mapped).length);
      })
      .catch(() => {
        if (cancelled) return;
        setCiFacilities([]);
        setUnmappedCiCount(0);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredFacilities = useMemo(() => {
    return facilities.filter((item) => {
      if (state && item.state_code !== state) return false;
      if (city && !(item.city ?? "").toLowerCase().includes(city.toLowerCase())) {
        return false;
      }
      if (facilitySource !== "all" && item.source !== facilitySource) return false;
      return true;
    });
  }, [facilities, state, city, facilitySource]);

  const visibleUstaCount = useMemo(
    () => filteredFacilities.filter((item) => item.source === "usta").length,
    [filteredFacilities],
  );
  const visibleOsmCount = useMemo(
    () => filteredFacilities.filter((item) => item.source === "osm").length,
    [filteredFacilities],
  );

  const filteredListings = useMemo(() => {
    const maxPrice = toNumber(maxMonthly);
    return listings.filter((item) => {
      if (state && item.state_code !== state) return false;
      if (city && !item.city.toLowerCase().includes(city.toLowerCase())) {
        return false;
      }
      if (status && item.status !== status) return false;
      if (maxPrice != null) {
        const price = toNumber(item.monthly_price_usd);
        if (price == null || price > maxPrice) return false;
      }
      return true;
    });
  }, [listings, state, city, status, maxMonthly]);

  const filteredCiFacilities = useMemo(() => {
    return ciFacilities.filter((item) => {
      if (!item.mapped) return false;
      if (state && item.facility.state !== state) return false;
      if (
        city &&
        !(item.facility.postal_city ?? "").toLowerCase().includes(city.toLowerCase())
      ) {
        return false;
      }
      if (!ciCategory) return true;
      const filter = CI_CATEGORY_FILTERS.find((entry) => entry.id === ciCategory);
      if (!filter) return true;
      return item.operators.some((operator) =>
        operator.types.some((type) => filter.types.includes(type)),
      );
    });
  }, [ciFacilities, state, city, ciCategory]);

  const ciAnchor = useMemo(() => {
    const listing = listings.find((item) => item.id === ciAnchorId);
    if (!listing || listing.latitude == null || listing.longitude == null) return null;
    return { latitude: listing.latitude, longitude: listing.longitude };
  }, [ciAnchorId, listings]);

  const filteredCities = useMemo(() => {
    const min = toNumber(minIncome);
    return cities.filter((item) => {
      if (state && item.state_code !== state) return false;
      if (city && !item.name.toLowerCase().includes(city.toLowerCase())) {
        return false;
      }
      if (min != null) {
        const income = toNumber(item.per_capita_income);
        if (income == null || income < min) return false;
      }
      return true;
    });
  }, [cities, state, city, minIncome]);

  if (loadError) {
    return <p className="text-sm text-error-fg">{loadError}</p>;
  }
  if (loading) {
    return <PageSkeleton label="Loading map data…" />;
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="space-y-4 rounded-[var(--radius-card)] border border-border bg-card p-4">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Filters</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Combine state, income, and price to find the next site.
          </p>
        </div>
        <Field label="State">
          <Select value={state} onChange={(event) => setState(event.target.value)}>
            <option value="">All</option>
            {US_STATES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.code} — {item.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="City">
          <Input
            value={city}
            onChange={(event) => setCity(event.target.value)}
            placeholder="Dallas, Plano…"
          />
        </Field>
        <Field label="Minimum per capita income (USD)">
          <Input
            type="number"
            min={0}
            value={minIncome}
            onChange={(event) => setMinIncome(event.target.value)}
            placeholder="35000"
          />
        </Field>
        <Field label="Maximum monthly land price (USD)">
          <Input
            type="number"
            min={0}
            value={maxMonthly}
            onChange={(event) => setMaxMonthly(event.target.value)}
            placeholder="15000"
          />
        </Field>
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

        <div className="space-y-2 border-t border-border pt-4">
          <p className="text-xs font-medium text-muted-foreground">
            Layers
          </p>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showFacilities}
              onChange={(event) => setShowFacilities(event.target.checked)}
            />
            Tennis Courts
          </label>
          <div className="grid grid-cols-3 gap-1 rounded-[var(--radius-control)] border border-border bg-muted p-1">
            {(
              [
                ["all", "All Sources"],
                ["usta", "USTA Only"],
                ["osm", "OSM Only"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`rounded-[var(--radius-badge)] px-2 py-1.5 text-xs ${
                  facilitySource === value
                    ? "bg-card font-medium text-foreground"
                    : "text-muted-foreground"
                }`}
                onClick={() => setFacilitySource(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showListings}
              onChange={(event) => setShowListings(event.target.checked)}
            />
            Land Listings
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showCities}
              onChange={(event) => setShowCities(event.target.checked)}
            />
            Cities (per capita income)
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showCi}
              onChange={(event) => setShowCi(event.target.checked)}
            />
            Competitive Intelligence
          </label>
          {showCi ? (
            <div className="space-y-2">
              <Field label="CI category">
                <Select
                  value={ciCategory}
                  onChange={(event) =>
                    setCiCategory(event.target.value as CiCategoryFilter | "")
                  }
                >
                  <option value="">All categories</option>
                  {CI_CATEGORY_FILTERS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Radius around land listing">
                <Select
                  value={String(ciRadius)}
                  onChange={(event) => setCiRadius(Number(event.target.value))}
                >
                  <option value="1">1 mi</option>
                  <option value="3">3 mi</option>
                  <option value="5">5 mi</option>
                </Select>
              </Field>
              <Field label="Anchor listing">
                <Select
                  value={ciAnchorId}
                  onChange={(event) => setCiAnchorId(event.target.value)}
                >
                  <option value="">No radius anchor</option>
                  {listings
                    .filter((item) => item.latitude != null && item.longitude != null)
                    .slice(0, 100)
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title}
                      </option>
                    ))}
                </Select>
              </Field>
              <p className="text-xs text-muted-foreground">
                Unmapped facilities: {formatNumber(unmappedCiCount)}. Pending geocodes are excluded from pins.
              </p>
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={() => setJumpTarget("dfw")}>
            Go to DFW
          </Button>
          <Button type="button" variant="secondary" onClick={() => setJumpTarget("texas")}>
            Texas
          </Button>
          <Button type="button" variant="ghost" onClick={() => setJumpTarget("us")}>
            U.S.
          </Button>
        </div>

        <div className="space-y-1 text-xs text-muted-foreground">
          <p>Visible courts: {formatNumber(filteredFacilities.length)}</p>
          <p>USTA courts: {formatNumber(visibleUstaCount)}</p>
          <p>OSM courts: {formatNumber(visibleOsmCount)}</p>
          <p>Visible listings: {formatNumber(filteredListings.length)}</p>
          <p>Visible cities: {formatNumber(filteredCities.length)}</p>
        </div>
      </aside>

      <div className="h-[70vh] overflow-hidden rounded-[var(--radius-card)] border border-border bg-card">
        <MapCanvas
          facilities={filteredFacilities}
          listings={filteredListings}
          cities={filteredCities}
          showFacilities={showFacilities}
          showListings={showListings}
          showCities={showCities}
          courtSource={facilitySource}
          jumpTarget={jumpTarget}
          ciFacilities={filteredCiFacilities}
          showCi={showCi}
          ciRadiusMiles={ciRadius}
          ciAnchor={ciAnchor}
        />
      </div>
    </div>
  );
}
