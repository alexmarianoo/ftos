"use client";

import { useEffect, useState } from "react";
import L from "leaflet";
import { Popup, useMap } from "react-leaflet";
import {
  DEAL_TYPE_LABELS,
  LISTING_STATUS_COLORS,
  LISTING_STATUS_LABELS,
  facilityColor,
  incomeColor,
} from "@/lib/constants";
import {
  formatAcres,
  formatNumber,
  formatSqft,
  formatUsd,
  formatUsdPrecise,
  safeHttpUrl,
} from "@/lib/format";
import type { MapCity, MapFacility, MapListing } from "@/lib/types";
import type { DealType, ListingStatus } from "@/lib/types";

type SelectedPoint =
  | { kind: "city"; item: MapCity }
  | { kind: "facility"; item: MapFacility }
  | { kind: "listing"; item: MapListing };

function inView(
  bounds: L.LatLngBounds,
  latitude: number | null,
  longitude: number | null,
) {
  if (latitude == null || longitude == null) return false;
  return bounds.contains([latitude, longitude]);
}

export function CanvasPoints({
  facilities,
  listings,
  cities,
  showFacilities,
  showListings,
  showCities,
}: {
  facilities: MapFacility[];
  listings: MapListing[];
  cities: MapCity[];
  showFacilities: boolean;
  showListings: boolean;
  showCities: boolean;
}) {
  const map = useMap();
  const [selected, setSelected] = useState<SelectedPoint | null>(null);
  const [bounds, setBounds] = useState(() => map.getBounds().pad(0.25));

  useEffect(() => {
    const updateBounds = () => setBounds(map.getBounds().pad(0.25));
    updateBounds();
    map.on("moveend", updateBounds);
    map.on("zoomend", updateBounds);
    return () => {
      map.off("moveend", updateBounds);
      map.off("zoomend", updateBounds);
    };
  }, [map]);

  useEffect(() => {
    const renderer = L.canvas({ padding: 0.5 });
    const layer = L.layerGroup().addTo(map);

    if (showCities) {
      for (const city of cities) {
        if (!inView(bounds, city.latitude, city.longitude)) continue;
        const marker = L.circleMarker(
          [city.latitude as number, city.longitude as number],
          {
            renderer,
            radius: 8,
            color: "#ffffff",
            weight: 1,
            fillColor: incomeColor(city.per_capita_income),
            fillOpacity: 0.75,
          },
        );
        marker.on("click", () => setSelected({ kind: "city", item: city }));
        marker.addTo(layer);
      }
    }

    if (showFacilities) {
      for (const facility of facilities) {
        if (!inView(bounds, facility.latitude, facility.longitude)) continue;
        const marker = L.circleMarker([facility.latitude, facility.longitude], {
          renderer,
          radius: 7,
          color: "#ffffff",
          weight: 1,
          fillColor: facilityColor(facility.source),
          fillOpacity: 0.9,
        });
        marker.on("click", () =>
          setSelected({ kind: "facility", item: facility }),
        );
        marker.addTo(layer);
      }
    }

    if (showListings) {
      for (const listing of listings) {
        if (!inView(bounds, listing.latitude, listing.longitude)) continue;
        const marker = L.circleMarker(
          [listing.latitude as number, listing.longitude as number],
          {
            renderer,
            radius: 8,
            color: "#ffffff",
            weight: 1,
            fillColor:
              LISTING_STATUS_COLORS[listing.status as ListingStatus] ?? "#6b7280",
            fillOpacity: 0.9,
          },
        );
        marker.on("click", () => setSelected({ kind: "listing", item: listing }));
        marker.addTo(layer);
      }
    }

    return () => {
      map.removeLayer(layer);
    };
  }, [
    bounds,
    cities,
    facilities,
    listings,
    map,
    showCities,
    showFacilities,
    showListings,
  ]);

  if (!selected) return null;

  if (selected.kind === "city") {
    const city = selected.item;
    if (city.latitude == null || city.longitude == null) return null;
    return (
      <Popup
        position={[city.latitude, city.longitude]}
        eventHandlers={{ remove: () => setSelected(null) }}
      >
        <div className="space-y-1 text-sm">
          <p className="font-semibold">
            {city.name}, {city.state_code}
          </p>
          <p>Condado: {city.county_name ?? "—"}</p>
          <p>População: {formatNumber(city.population)}</p>
          <p>Renda per capita: {formatUsd(city.per_capita_income)}</p>
          <p>
            Renda familiar mediana: {formatUsd(city.median_household_income)}
          </p>
        </div>
      </Popup>
    );
  }

  if (selected.kind === "facility") {
    const facility = selected.item;
    const website = safeHttpUrl(facility.website);
    return (
      <Popup
        position={[facility.latitude, facility.longitude]}
        eventHandlers={{ remove: () => setSelected(null) }}
      >
        <div className="space-y-1 text-sm">
          <p className="font-semibold">{facility.name}</p>
          <p>
            Fonte: {facility.source.toUpperCase()} · {facility.city ?? "—"},{" "}
            {facility.state_code ?? "—"}
          </p>
          <p>Quadras: {formatNumber(facility.court_count)}</p>
          <p>
            Indoor / outdoor: {formatNumber(facility.indoor_courts)} /{" "}
            {formatNumber(facility.outdoor_courts)}
          </p>
          <p>Superfície: {facility.surface_types?.join(", ") || "—"}</p>
          <p>
            Luzes:{" "}
            {facility.has_lights == null
              ? "—"
              : facility.has_lights
                ? "Sim"
                : "Não"}{" "}
            · Pública:{" "}
            {facility.is_public == null
              ? "—"
              : facility.is_public
                ? "Sim"
                : "Não"}
          </p>
          {website ? (
            <a
              href={website}
              target="_blank"
              rel="noreferrer"
              className="text-blue-700 underline"
            >
              Website
            </a>
          ) : null}
        </div>
      </Popup>
    );
  }

  const listing = selected.item;
  if (listing.latitude == null || listing.longitude == null) return null;
  const listingUrl = safeHttpUrl(listing.source_url);
  return (
    <Popup
      position={[listing.latitude, listing.longitude]}
      eventHandlers={{ remove: () => setSelected(null) }}
    >
      <div className="space-y-1 text-sm">
        <p className="font-semibold">{listing.title}</p>
        <p>
          {listing.city}, {listing.state_code} ·{" "}
          {LISTING_STATUS_LABELS[listing.status as ListingStatus] ??
            listing.status}
        </p>
        <p>
          {DEAL_TYPE_LABELS[listing.deal_type as DealType] ?? listing.deal_type}
        </p>
        <p>
          {formatAcres(listing.acres)} · {formatSqft(listing.sqft)}
        </p>
        <p>
          Mensal: {formatUsdPrecise(listing.monthly_price_usd)} · Venda:{" "}
          {formatUsd(listing.sale_price_usd)}
        </p>
        <p>Zoning: {listing.zoning ?? "—"}</p>
        <p>
          Estimativa de quadras: {formatNumber(listing.fits_courts_estimate)}
        </p>
        {listing.notes ? <p>Notas: {listing.notes}</p> : null}
        {listingUrl ? (
          <a
            href={listingUrl}
            target="_blank"
            rel="noreferrer"
            className="text-blue-700 underline"
          >
            Ver anúncio
          </a>
        ) : null}
      </div>
    </Popup>
  );
}
