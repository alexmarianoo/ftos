import { ListingsTable } from "@/components/listings-table";
import { PageHeader } from "@/components/ui";
import { getLandListings } from "@/lib/queries";

export default async function ListingsPage() {
  const listings = await getLandListings();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Terrenos"
        description="Pipeline de land listings: filtre, atualize status, edite notas e cadastre oportunidades manuais. Valores em USD, acres e sq ft."
      />
      <ListingsTable listings={listings} />
    </div>
  );
}
