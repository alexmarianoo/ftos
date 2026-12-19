import { ListingsTable } from "@/components/listings-table";
import { PageHeader } from "@/components/ui";
import { getLandListings } from "@/lib/queries";

export default async function ListingsPage() {
  const listings = await getLandListings();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Land Listings"
        description="Land listing pipeline: filter, update status, edit notes, and add opportunities manually. Values are in USD, acres, and sq ft."
      />
      <ListingsTable listings={listings} />
    </div>
  );
}
