"use client";

import {
  FACILITY_COURT_TIERS,
  LISTING_MARKER_FILL,
  LISTING_MARKER_STROKE,
  USTA_MARKER_FILL,
  USTA_MARKER_STROKE,
} from "@/lib/constants";

export function MapLegend({
  showFacilities,
  showListings,
}: {
  showFacilities: boolean;
  showListings: boolean;
}) {
  if (!showFacilities && !showListings) return null;

  return (
    <div className="pointer-events-none absolute bottom-4 left-4 z-[500] max-h-[70vh] overflow-y-auto rounded-[var(--radius-card)] border border-border bg-card p-3 text-xs text-foreground">
      <p className="mb-2 font-medium text-muted-foreground">Legend</p>
      <ul className="space-y-1.5">
        {showFacilities ? (
          <LegendItem
            fill={USTA_MARKER_FILL}
            stroke={USTA_MARKER_STROKE}
            label="Tennis Courts (USTA)"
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
                        backgroundColor: USTA_MARKER_FILL,
                        borderColor: USTA_MARKER_STROKE,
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
        {showListings ? (
          <LegendItem
            fill={LISTING_MARKER_FILL}
            stroke={LISTING_MARKER_STROKE}
            label="Land Listings"
          />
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
