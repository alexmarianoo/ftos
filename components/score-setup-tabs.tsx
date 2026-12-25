"use client";

import { useState } from "react";
import { CiScoreSetupForm } from "@/components/ci/ci-score-setup-form";
import { ScoreSetupForm } from "@/components/score-setup-form";
import type { CiSnapshot } from "@/lib/ci/types";
import type { ScoreSettingsForm } from "@/lib/score-settings";

export function ScoreSetupTabs({
  marketForm,
  updatedAt,
  snapshot,
}: {
  marketForm: ScoreSettingsForm;
  updatedAt: string;
  snapshot: CiSnapshot;
}) {
  const [tab, setTab] = useState<"market" | "competitive">("market");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1 rounded-[var(--radius-control)] border border-border bg-muted p-1">
        <button
          type="button"
          className={`rounded-[var(--radius-badge)] px-3 py-1.5 text-sm ${
            tab === "market" ? "bg-card font-medium text-foreground" : "text-muted-foreground"
          }`}
          onClick={() => setTab("market")}
        >
          Market Score
        </button>
        <button
          type="button"
          className={`rounded-[var(--radius-badge)] px-3 py-1.5 text-sm ${
            tab === "competitive" ? "bg-card font-medium text-foreground" : "text-muted-foreground"
          }`}
          onClick={() => setTab("competitive")}
        >
          Competitive Score
        </button>
      </div>
      {tab === "market" ? (
        <ScoreSetupForm initial={marketForm} updatedAt={updatedAt} />
      ) : (
        <CiScoreSetupForm models={snapshot.scoreModels} snapshot={snapshot} />
      )}
    </div>
  );
}
