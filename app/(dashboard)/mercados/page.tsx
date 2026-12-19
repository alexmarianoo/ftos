import { MarketsTable } from "@/components/markets-table";
import { PageHeader } from "@/components/ui";
import { getMarkets } from "@/lib/queries";

export default async function MarketsPage() {
  const markets = await getMarkets();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Markets"
        description="City ranking with population, income, court supply, people per court, and opportunity score."
      />
      <MarketsTable markets={markets} />
    </div>
  );
}
