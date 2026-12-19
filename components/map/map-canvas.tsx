"use client";

import { useEffect } from "react";
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import {
  DEAL_TYPE_LABELS,
  DFW_CENTER,
  DFW_ZOOM,
  LISTING_STATUS_COLORS,
  LISTING_STATUS_LABELS,
  TEXAS_CENTER,
  TEXAS_ZOOM,
  US_CENTER,
  US_ZOOM,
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

type JumpTarget = "us" | "dfw" | "texas" | null;

function MapJumper({ target }: { target: JumpTarget }) {
  const map = useMap();

  useEffect(() => {
    if (target === "dfw") map.flyTo(DFW_CENTER, DFW_ZOOM, { duration: 0.8 });
    if (target === "texas") map.flyTo(TEXAS_CENTER, TEXAS_ZOOM, { duration: 0.8 });
    if (target === "us") map.flyTo(US_CENTER, US_ZOOM, { duration: 0.8 });
  }, [map, target]);

  return null;
}

export default function MapCanvas({
  facilities,
  listings,
  cities,
  showFacilities,
  showListings,
  showCities,
  jumpTarget,
}: {
  facilities: MapFacility[];
  listings: MapListing[];
  cities: MapCity[];
  showFacilities: boolean;
  showListings: boolean;
  showCities: boolean;
  jumpTarget: JumpTarget;
}) {
  return (
    <MapContainer
      center={US_CENTER}
      zoom={US_ZOOM}
      className="h-full w-full"
      scrollWheelZoom
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <MapJumper target={jumpTarget} />

      {showCities
        ? cities
            .filter((city) => city.latitude != null && city.longitude != null)
            .map((city) => (
              <CircleMarker
                key={`city-${city.id}`}
                center={[city.latitude as number, city.longitude as number]}
                radius={8}
                pathOptions={{
                  color: "#ffffff",
                  weight: 1,
                  fillColor: incomeColor(city.per_capita_income),
                  fillOpacity: 0.75,
                }}
              >
                <Popup>
                  <div className="space-y-1 text-sm">
                    <p className="font-semibold">
                      {city.name}, {city.state_code}
                    </p>
                    <p>Condado: {city.county_name ?? "—"}</p>
                    <p>População: {formatNumber(city.population)}</p>
                    <p>Renda per capita: {formatUsd(city.per_capita_income)}</p>
                    <p>
                      Renda familiar mediana:{" "}
                      {formatUsd(city.median_household_income)}
                    </p>
                  </div>
                </Popup>
              </CircleMarker>
            ))
        : null}

      {showFacilities
        ? facilities.map((facility) => (
            <CircleMarker
              key={`facility-${facility.id}`}
              center={[facility.latitude, facility.longitude]}
              radius={7}
              pathOptions={{
                color: "#ffffff",
                weight: 1,
                fillColor: facilityColor(facility.source),
                fillOpacity: 0.9,
              }}
            >
              <Popup>
                <div className="space-y-1 text-sm">
                  <p className="font-semibold">{facility.name}</p>
                  <p>
                    Fonte: {facility.source.toUpperCase()} ·{" "}
                    {facility.city ?? "—"}, {facility.state_code ?? "—"}
                  </p>
                  <p>Quadras: {formatNumber(facility.court_count)}</p>
                  <p>
                    Indoor / outdoor: {formatNumber(facility.indoor_courts)} /{" "}
                    {formatNumber(facility.outdoor_courts)}
                  </p>
                  <p>
                    Superfície: {facility.surface_types?.join(", ") || "—"}
                  </p>
                  <p>
                    Luzes: {facility.has_lights == null ? "—" : facility.has_lights ? "Sim" : "Não"}{" "}
                    · Pública:{" "}
                    {facility.is_public == null
                      ? "—"
                      : facility.is_public
                        ? "Sim"
                        : "Não"}
                  </p>
                  {safeHttpUrl(facility.website) ? (
                    <a
                      href={safeHttpUrl(facility.website) ?? undefined}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-700 underline"
                    >
                      Website
                    </a>
                  ) : null}
                </div>
              </Popup>
            </CircleMarker>
          ))
        : null}

      {showListings
        ? listings
            .filter(
              (listing) => listing.latitude != null && listing.longitude != null,
            )
            .map((listing) => (
              <CircleMarker
                key={`listing-${listing.id}`}
                center={[listing.latitude as number, listing.longitude as number]}
                radius={8}
                pathOptions={{
                  color: "#ffffff",
                  weight: 1,
                  fillColor:
                    LISTING_STATUS_COLORS[listing.status as ListingStatus] ??
                    "#6b7280",
                  fillOpacity: 0.9,
                }}
              >
                <Popup>
                  <div className="space-y-1 text-sm">
                    <p className="font-semibold">{listing.title}</p>
                    <p>
                      {listing.city}, {listing.state_code} ·{" "}
                      {LISTING_STATUS_LABELS[listing.status as ListingStatus] ??
                        listing.status}
                    </p>
                    <p>
                      {DEAL_TYPE_LABELS[listing.deal_type as DealType] ??
                        listing.deal_type}
                    </p>
                    <p>
                      {formatAcres(listing.acres)} · {formatSqft(listing.sqft)}
                    </p>
                    <p>
                      Mensal: {formatUsdPrecise(listing.monthly_price_usd)} ·
                      Venda: {formatUsd(listing.sale_price_usd)}
                    </p>
                    <p>Zoning: {listing.zoning ?? "—"}</p>
                    <p>
                      Estimativa de quadras:{" "}
                      {formatNumber(listing.fits_courts_estimate)}
                    </p>
                    {listing.notes ? <p>Notas: {listing.notes}</p> : null}
                    {safeHttpUrl(listing.source_url) ? (
                      <a
                        href={safeHttpUrl(listing.source_url) ?? undefined}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-700 underline"
                      >
                        Ver anúncio
                      </a>
                    ) : null}
                  </div>
                </Popup>
              </CircleMarker>
            ))
        : null}
    </MapContainer>
  );
}
