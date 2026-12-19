"use client";

import {
  LISTING_MARKER_FILL,
  LISTING_MARKER_STROKE,
  OSM_MARKER_FILL,
  OSM_MARKER_STROKE,
  USTA_MARKER_FILL,
  USTA_MARKER_STROKE,
  incomeColor,
} from "@/lib/constants";

export function MapLegend({
  showFacilities,
  showListings,
  showCities,
  courtSource,
}: {
  showFacilities: boolean;
  showListings: boolean;
  showCities: boolean;
  courtSource: "all" | "usta" | "osm";
}) {
  if (!showFacilities && !showListings && !showCities) return null;

  return (
    <div className="pointer-events-none absolute bottom-4 left-4 z-[500] rounded-xl border border-[var(--line)] bg-white/95 p-3 text-xs text-[var(--ink)] shadow-lg">
      <p className="mb-2 font-semibold uppercase tracking-wide text-[var(--muted)]">
        Legend
      </p>
      <ul className="space-y-1.5">
        {showFacilities && courtSource !== "osm" ? (
          <LegendItem
            fill={USTA_MARKER_FILL}
            stroke={USTA_MARKER_STROKE}
            label="Tennis Courts (USTA)"
          />
        ) : null}
        {showFacilities && courtSource !== "usta" ? (
          <LegendItem
            fill={OSM_MARKER_FILL}
            stroke={OSM_MARKER_STROKE}
            label="Tennis Courts (OSM)"
          />
        ) : null}
        {showListings ? (
          <LegendItem
            fill={LISTING_MARKER_FILL}
            stroke={LISTING_MARKER_STROKE}
            label="Land Listings"
          />
        ) : null}
        {showCities ? (
          <>
            <LegendItem
              fill={incomeColor(65000)}
              stroke="#ffffff"
              label="Cities: $60,000+ per capita"
            />
            <LegendItem
              fill={incomeColor(50000)}
              stroke="#ffffff"
              label="Cities: $45,000–$59,999"
            />
            <LegendItem
              fill={incomeColor(40000)}
              stroke="#ffffff"
              label="Cities: $35,000–$44,999"
            />
            <LegendItem
              fill={incomeColor(30000)}
              stroke="#ffffff"
              label="Cities: $25,000–$34,999"
            />
            <LegendItem
              fill={incomeColor(20000)}
              stroke="#ffffff"
              label="Cities: under $25,000"
            />
            <LegendItem
              fill={incomeColor(null)}
              stroke="#ffffff"
              label="Cities: income unknown"
            />
          </>
        ) : null}
      </ul>
    </div>
  );
}

function LegendItem({
  fill,
  stroke,
  label,
}: {
  fill: string;
  stroke: string;
  label: string;
}) {
  return (
    <li className="flex items-center gap-2">
      <span
        className="inline-block h-3 w-3 rounded-full border"
        style={{ backgroundColor: fill, borderColor: stroke }}
      />
      {label}
    </li>
  );
}
