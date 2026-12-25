import { ScoreSetupTabs } from "@/components/score-setup-tabs";
import { EmptyState, PageHeader } from "@/components/ui";
import { getCiSnapshot } from "@/lib/ci/queries";
import { getScoreSettings } from "@/lib/queries";
import { settingsToForm } from "@/lib/score-settings";

export default async function ScoreSetupPage() {
  const [settings, snapshot] = await Promise.all([getScoreSettings(), getCiSnapshot()]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Score Setup"
        description="Market Score and Competitive Score are independent. Changing competitive weights never recalculates city opportunity scores."
      />
      {settings ? (
        <ScoreSetupTabs
          marketForm={settingsToForm(settings)}
          updatedAt={settings.updated_at}
          snapshot={snapshot}
        />
      ) : (
        <EmptyState
          title="Score settings are missing"
          description="The score_settings row with id = 1 was not found."
          hint="Apply the score settings migration, then reload this page."
        />
      )}
    </div>
  );
}
