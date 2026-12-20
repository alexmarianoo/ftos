import { MarketsPageClient } from "@/components/markets-page-client";
import { PageHeader } from "@/components/ui";

export default function MarketsPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Markets"
        description="City ranking with population, income, court supply, people per court, and opportunity score."
      />
      <MarketsPageClient />
    </div>
  );
}
