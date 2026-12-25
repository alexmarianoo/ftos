"use client";

import {
  CITY_MARKER_STROKE,
  FACILITY_COURT_TIERS,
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
  showCi = false,
}: {
  showFacilities: boolean;
  showListings: boolean;
  showCities: boolean;
  courtSource: "all" | "usta" | "osm";
  showCi?: boolean;
}) {
  if (!showFacilities && !showListings && !showCities && !showCi) return null;

  const scaleFill =
    courtSource === "osm" ? OSM_MARKER_FILL : USTA_MARKER_FILL;
  const scaleStroke =
    courtSource === "osm" ? OSM_MARKER_STROKE : USTA_MARKER_STROKE;

  return (
    <div className="pointer-events-none absolute bottom-4 left-4 z-[500] max-h-[70vh] overflow-y-auto rounded-[var(--radius-card)] border border-border bg-card p-3 text-xs text-foreground">
      <p className="mb-2 font-medium text-muted-foreground">Legend</p>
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
        {showFacilities ? (
          <li className="pt-1">
            <p className="mb-1.5 font-medium text-muted-foreground">
              Court count
            </p>
            <ul className="space-y-1.5">
              {FACILITY_COURT_TIERS.map((tier) => (
                <li key={tier.id} className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center">
                    <span
                      className="inline-block rounded-full border"
                      style={{
                        width: tier.radius * 2,
                        height: tier.radius * 2,
                        backgroundColor: scaleFill,
                        borderColor: scaleStroke,
                      }}
                    />
                  </span>
                  {tier.label}
                </li>
              ))}
            </ul>
            <p className="mt-1.5 text-muted-foreground">
              Unknown or zero court counts use the smallest marker.
            </p>
          </li>
        ) : null}
        {showCi ? (
          <LegendItem fill="#93c5fd" stroke="#1e3a8a" label="Competitive Intelligence facilities" />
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
              stroke={CITY_MARKER_STROKE}
              label="Cities: $60,000+ per capita"
            />
            <LegendItem
              fill={incomeColor(50000)}
              stroke={CITY_MARKER_STROKE}
              label="Cities: $45,000–$59,999"
            />
            <LegendItem
              fill={incomeColor(40000)}
              stroke={CITY_MARKER_STROKE}
              label="Cities: $35,000–$44,999"
            />
            <LegendItem
              fill={incomeColor(30000)}
              stroke={CITY_MARKER_STROKE}
              label="Cities: $25,000–$34,999"
            />
            <LegendItem
              fill={incomeColor(20000)}
              stroke={CITY_MARKER_STROKE}
              label="Cities: under $25,000"
            />
            <LegendItem
              fill={incomeColor(null)}
              stroke={CITY_MARKER_STROKE}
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
