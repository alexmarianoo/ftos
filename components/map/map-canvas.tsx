"use client";

import { MapContainer, TileLayer } from "react-leaflet";
import { CanvasPoints } from "@/components/map/canvas-points";
import { MapLegend } from "@/components/map/map-legend";
import { US_CENTER, US_ZOOM } from "@/lib/constants";
import type { MapFacility, MapListing } from "@/lib/types";

export default function MapCanvas({
  facilities,
  listings,
  showFacilities,
  showListings,
}: {
  facilities: MapFacility[];
  listings: MapListing[];
  showFacilities: boolean;
  showListings: boolean;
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
        <CanvasPoints
          facilities={facilities}
          listings={listings}
          showFacilities={showFacilities}
          showListings={showListings}
        />
      </MapContainer>
      <MapLegend showFacilities={showFacilities} showListings={showListings} />
    </div>
  );
}
