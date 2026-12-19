import { FacilitiesTable } from "@/components/facilities-table";
import { PageHeader } from "@/components/ui";
import { getTennisFacilities } from "@/lib/queries";

export default async function FacilitiesPage() {
  const facilities = await getTennisFacilities();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quadras"
        description="Inventário de instalações USTA, OSM, Google Places e cadastros manuais, com contagem de quadras, superfície, luzes e acesso."
      />
      <FacilitiesTable facilities={facilities} />
    </div>
  );
}
