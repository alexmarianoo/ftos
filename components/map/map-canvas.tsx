"use client";

import { useEffect, useSyncExternalStore } from "react";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import { CanvasPoints } from "@/components/map/canvas-points";
import { MapLegend } from "@/components/map/map-legend";
import {
  DFW_CENTER,
  DFW_ZOOM,
  TEXAS_CENTER,
  TEXAS_ZOOM,
  US_CENTER,
  US_ZOOM,
} from "@/lib/constants";
import { isDarkTheme } from "@/lib/theme";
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
}: {
  facilities: MapFacility[];
  listings: MapListing[];
  cities: MapCity[];
  showFacilities: boolean;
  showListings: boolean;
  showCities: boolean;
  courtSource: "all" | "usta" | "osm";
  jumpTarget: JumpTarget;
}) {
  const dark = useSyncExternalStore(
    (onStoreChange) => {
      window.addEventListener("ftos-theme", onStoreChange);
      return () => window.removeEventListener("ftos-theme", onStoreChange);
    },
    isDarkTheme,
    () => true,
  );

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
          key={dark ? "dark" : "light"}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url={
            dark
              ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          }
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
      </MapContainer>
      <MapLegend
        showFacilities={showFacilities}
        showListings={showListings}
        showCities={showCities}
        courtSource={courtSource}
      />
    </div>
  );
}
