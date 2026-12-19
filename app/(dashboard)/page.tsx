import { MapPageClient } from "@/components/map/map-page-client";
import { EmptyState, PageHeader } from "@/components/ui";
import { getMapData } from "@/lib/queries";

export default async function MapPage() {
  const { facilities, listings, cities } = await getMapData();
  const empty =
    facilities.length === 0 && listings.length === 0 && cities.length === 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Map"
        description="National view of tennis courts, land listings, and per capita income. Use the DFW / Texas shortcut for the priority market."
      />
      {empty ? (
        <EmptyState
          title="The map has no points yet"
          description="Cities, courts, and land listings appear here as soon as the tables are populated."
          hint="Populate public.cities with the Census sync, public.tennis_facilities with USTA/OSM, and public.land_listings via POST /api/ingest/listings. The U.S. basemap remains available after sign-in."
        />
      ) : null}
      <MapPageClient
        facilities={facilities}
        listings={listings}
        cities={cities}
      />
    </div>
  );
}
