import { CiHubClient } from "@/components/ci/ci-hub-client";
import { PageHeader } from "@/components/ui";
import { getCiSnapshot } from "@/lib/ci/queries";

export default async function CompetitiveIntelligencePage() {
  const snapshot = await getCiSnapshot();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Competitive Intelligence"
        description="Mapped competitors, facilities, programs, pricing, memberships, and review tasks. Fast Tennis is Tennis for Everyone: kids and adults, beginners to advanced. Market Score is independent of this module."
      />
      <CiHubClient snapshot={snapshot} />
    </div>
  );
}
