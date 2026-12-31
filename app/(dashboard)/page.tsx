import { MapPageClient } from "@/components/map/map-page-client";
import { PageHeader } from "@/components/ui";

export default function MapPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Map"
        description="National view of tennis courts and land listings."
      />
      <MapPageClient />
    </div>
  );
}
