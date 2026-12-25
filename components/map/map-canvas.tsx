"use client";

import { useEffect } from "react";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import { CanvasPoints } from "@/components/map/canvas-points";
import { CiMapLayer } from "@/components/map/ci-map-layer";
import { MapLegend } from "@/components/map/map-legend";
import type { mapFacilities } from "@/lib/ci/analyze";
import {
  DFW_CENTER,
  DFW_ZOOM,
  TEXAS_CENTER,
  TEXAS_ZOOM,
  US_CENTER,
  US_ZOOM,
} from "@/lib/constants";
import type { MapCity, MapFacility, MapListing } from "@/lib/types";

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
  courtSource,
  jumpTarget,
  ciFacilities = [],
  showCi = false,
  ciRadiusMiles = 3,
  ciAnchor = null,
}: {
  facilities: MapFacility[];
  listings: MapListing[];
  cities: MapCity[];
  showFacilities: boolean;
  showListings: boolean;
  showCities: boolean;
  courtSource: "all" | "usta" | "osm";
  jumpTarget: JumpTarget;
  ciFacilities?: ReturnType<typeof mapFacilities>;
  showCi?: boolean;
  ciRadiusMiles?: number;
  ciAnchor?: { latitude: number; longitude: number } | null;
}) {
  return (
    <div className="relative h-full w-full">
      <MapContainer
        center={US_CENTER}
        zoom={US_ZOOM}
        className="h-full w-full"
        scrollWheelZoom
        preferCanvas
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        <MapJumper target={jumpTarget} />
        <CanvasPoints
          facilities={facilities}
          listings={listings}
          cities={cities}
          showFacilities={showFacilities}
          showListings={showListings}
          showCities={showCities}
        />
        <CiMapLayer
          facilities={ciFacilities}
          visible={showCi}
          radiusMiles={ciRadiusMiles}
          anchor={ciAnchor}
        />
      </MapContainer>
      <MapLegend
        showFacilities={showFacilities}
        showListings={showListings}
        showCities={showCities}
        courtSource={courtSource}
        showCi={showCi}
      />
    </div>
  );
}
