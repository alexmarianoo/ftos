import { FacilitiesTable } from "@/components/facilities-table";
import { PageHeader } from "@/components/ui";
import { getTennisFacilities } from "@/lib/queries";

export default async function FacilitiesPage() {
  const facilities = await getTennisFacilities();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tennis Courts"
        description="Inventory of USTA, OSM, Google Places, and manual facilities, with court counts, surfaces, lights, and access."
      />
      <FacilitiesTable facilities={facilities} />
    </div>
  );
}
