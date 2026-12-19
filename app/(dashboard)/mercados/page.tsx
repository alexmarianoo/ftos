import { MarketsTable } from "@/components/markets-table";
import { PageHeader } from "@/components/ui";
import { getMarkets } from "@/lib/queries";

export default async function MarketsPage() {
  const markets = await getMarkets();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Mercados"
        description="Ranking de cidades com população, renda, oferta de quadras, pessoas por quadra e opportunity score."
      />
      <MarketsTable markets={markets} />
    </div>
  );
}
