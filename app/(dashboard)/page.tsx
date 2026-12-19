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
        title="Mapa"
        description="Visão nacional de quadras, terrenos e renda per capita. Use o atalho de DFW / Texas para o mercado prioritário."
      />
      {empty ? (
        <EmptyState
          title="O mapa ainda não tem pontos"
          description="Cidades, quadras e terrenos aparecem aqui assim que as tabelas forem populadas."
          hint="Popule public.cities com o sync do Census, public.tennis_facilities com USTA/OSM e public.land_listings via POST /api/ingest/listings. Enquanto isso, o mapa-base dos EUA continua disponível após o login."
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
