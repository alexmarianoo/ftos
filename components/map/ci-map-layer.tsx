"use client";

import { useEffect } from "react";
import L from "leaflet";
import { useMap } from "react-leaflet";
import { formatScore } from "@/lib/ci/format";
import type { mapFacilities } from "@/lib/ci/analyze";
import { escapeHtml, formatNumber, formatUsdPrecise } from "@/lib/format";

type CiMapFacility = ReturnType<typeof mapFacilities>[number];

export function CiMapLayer({
  facilities,
  visible,
  radiusMiles,
  anchor,
}: {
  facilities: CiMapFacility[];
  visible: boolean;
  radiusMiles: number;
  anchor: { latitude: number; longitude: number } | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (!visible) return;
    const layer = L.layerGroup().addTo(map);

    if (anchor) {
      L.circle([anchor.latitude, anchor.longitude], {
        radius: radiusMiles * 1609.344,
        color: "#3b82f6",
        weight: 1,
        fillOpacity: 0.05,
      }).addTo(layer);
    }

    for (const item of facilities) {
      if (!item.mapped || item.facility.latitude == null || item.facility.longitude == null) {
        continue;
      }
      if (anchor) {
        const distance = map.distance(
          [anchor.latitude, anchor.longitude],
          [item.facility.latitude, item.facility.longitude],
        );
        if (distance > radiusMiles * 1609.344) continue;
      }
      const marker = L.circleMarker([item.facility.latitude, item.facility.longitude], {
        radius: 9,
        color: "#1e3a8a",
        weight: 2,
        fillColor: "#93c5fd",
        fillOpacity: 0.95,
      });
      const operators =
        item.operators.map((operator) => escapeHtml(operator.name)).join(", ") || "—";
      const price =
        item.priceMin == null
          ? "—"
          : item.priceMin === item.priceMax
            ? formatUsdPrecise(item.priceMin)
            : `${formatUsdPrecise(item.priceMin)}–${formatUsdPrecise(item.priceMax)}`;
      marker.bindPopup(
        `<div class="space-y-1 text-sm">
          <p><strong>${escapeHtml(item.facility.name)}</strong></p>
          <p>Operators: ${operators}</p>
          <p>Courts: ${formatNumber(item.facility.total_courts)}</p>
          <p>Price range: ${price}</p>
          <p>CSS: ${item.score ? formatScore(item.score.css.css, item.score.css.cssMin, item.score.css.cssMax) : "—"}</p>
          <p>DCS: ${item.score ? formatNumber(item.score.dcs.dcs, 1) : "—"}</p>
          <p><a href="/competitive-intelligence">View details</a></p>
        </div>`,
      );
      marker.addTo(layer);
    }

    return () => {
      map.removeLayer(layer);
    };
  }, [anchor, facilities, map, radiusMiles, visible]);

  return null;
}
