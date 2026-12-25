"use client";

import { useMemo, useState } from "react";
import { CiCompetitorsTab } from "@/components/ci/ci-competitors-tab";
import { CiDataReviewTab } from "@/components/ci/ci-data-review-tab";
import { CiOverviewTab } from "@/components/ci/ci-overview-tab";
import { CiPriceBenchmarkTab } from "@/components/ci/ci-price-benchmark-tab";
import type { CiSnapshot } from "@/lib/ci/types";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "competitors", label: "Competitors" },
  { id: "pricing", label: "Price Benchmark" },
  { id: "review", label: "Data Review" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function CiHubClient({ snapshot }: { snapshot: CiSnapshot }) {
  const [tab, setTab] = useState<TabId>("overview");
  const openTasks = useMemo(
    () => snapshot.reviewTasks.filter((task) => task.status === "open").length,
    [snapshot.reviewTasks],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1 rounded-[var(--radius-control)] border border-border bg-muted p-1">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`rounded-[var(--radius-badge)] px-3 py-1.5 text-sm ${
              tab === item.id
                ? "bg-card font-medium text-foreground"
                : "text-muted-foreground"
            }`}
            onClick={() => setTab(item.id)}
          >
            {item.label}
            {item.id === "review" ? ` (${openTasks})` : ""}
          </button>
        ))}
      </div>
      {tab === "overview" ? <CiOverviewTab snapshot={snapshot} onOpenTab={setTab} /> : null}
      {tab === "competitors" ? <CiCompetitorsTab snapshot={snapshot} /> : null}
      {tab === "pricing" ? <CiPriceBenchmarkTab snapshot={snapshot} /> : null}
      {tab === "review" ? <CiDataReviewTab snapshot={snapshot} /> : null}
    </div>
  );
}
