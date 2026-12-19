import { FacilitiesPageClient } from "@/components/facilities-page-client";
import { PageHeader } from "@/components/ui";

export default function FacilitiesPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Tennis Courts"
        description="Inventory of USTA, OSM, Google Places, and manual facilities, with court counts, surfaces, lights, and access."
      />
      <FacilitiesPageClient />
    </div>
  );
}
