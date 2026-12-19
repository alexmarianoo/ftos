import { ScoreSetupForm } from "@/components/score-setup-form";
import { EmptyState, PageHeader } from "@/components/ui";
import { getScoreSettings } from "@/lib/queries";
import { settingsToForm } from "@/lib/score-settings";

export default async function ScoreSetupPage() {
  const settings = await getScoreSettings();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Score Setup"
        description="Configure opportunity score weights, income mix, and eligibility rules, then recalculate market scores."
      />
      {settings ? (
        <ScoreSetupForm initial={settingsToForm(settings)} updatedAt={settings.updated_at} />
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
