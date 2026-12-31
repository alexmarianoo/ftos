"use client";

import { useMemo } from "react";
import { SortableTh } from "@/components/sortable-th";
import { Badge, Card, Table, Td, THead } from "@/components/ui";
import { sortRows, type SortValue } from "@/lib/table-sort";
import { useTableSort } from "@/lib/use-table-sort";
import { scoreSnapshotCompetitors } from "@/lib/ci/analyze";
import { formatScore } from "@/lib/ci/format";
import type { CiSnapshot } from "@/lib/ci/types";
import { formatNumber } from "@/lib/format";

export function CiOverviewTab({
  snapshot,
  onOpenTab,
}: {
  snapshot: CiSnapshot;
  onOpenTab: (tab: "overview" | "competitors" | "pricing" | "review") => void;
}) {
  const scored = useMemo(() => scoreSnapshotCompetitors(snapshot), [snapshot]);
  const linkedUsta = snapshot.facilities.filter((item) => item.tennis_facility_id).length;
  const openTasks = snapshot.reviewTasks.filter((task) => task.status === "open");
  const cssValues = scored.flatMap((item) =>
    item.scoredFacilities.map((row) => row.score.css),
  );
  const dcsValues = scored.flatMap((item) =>
    item.scoredFacilities.map((row) => row.score.dcs.dcs),
  );
  const completeCss = cssValues.filter((item) => item.css != null);
  const avgCss =
    completeCss.length === 0
      ? null
      : completeCss.reduce((sum, item) => sum + (item.css ?? 0), 0) / completeCss.length;
  const avgDcs =
    dcsValues.length === 0
      ? null
      : dcsValues.reduce((sum, value) => sum + value, 0) / dcsValues.length;

  const byCity = useMemo(() => {
    const counts = new Map<string, number>();
    for (const facility of snapshot.facilities) {
      const key = `${facility.postal_city ?? "Unknown city"}, ${facility.state ?? "—"}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [snapshot.facilities]);

  const byCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const competitor of snapshot.competitors) {
      const key = competitor.category ?? "Uncategorized";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [snapshot.competitors]);

  const { sortKey, direction, toggleSort } = useTableSort<
    "name" | "facility" | "css"
  >("css", "desc");
  const threats = useMemo(() => {
    const rows = scored.flatMap((item) =>
      item.scoredFacilities.map((row) => ({
        name: item.competitor.name,
        facility: row.facility?.name ?? "Brand-level",
        css: row.score.css,
      })),
    );
    const sorted = sortKey
      ? sortRows(rows, (row) => {
          const values: Record<string, SortValue> = {
            name: row.name,
            facility: row.facility,
            css: row.css.css ?? row.css.cssMax,
          };
          return values[sortKey] ?? null;
        }, direction)
      : rows;
    return sorted.slice(0, 5);
  }, [direction, scored, sortKey]);

  const kpis = [
    { label: "Mapped competitors", value: snapshot.competitors.length },
    { label: "Physical facilities", value: snapshot.facilities.length },
    { label: "Linked USTA facilities", value: linkedUsta },
    { label: "Pricing offers", value: snapshot.offers.length },
    { label: "Open review tasks", value: openTasks.length },
    { label: "Average CSS", value: avgCss, digits: 1 },
    { label: "Average DCS", value: avgDcs, digits: 1 },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label} className="p-4">
            <p className="text-xs text-muted-foreground">{kpi.label}</p>
            <p className="mt-2 text-[1.75rem] font-semibold leading-9 tracking-[-0.02em] tabular-nums">
              {kpi.value == null ? "—" : formatNumber(kpi.value, kpi.digits ?? 0)}
            </p>
          </Card>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        Average CSS uses only fully scored facilities. Partial scores stay as intervals in competitor detail. Unknown values are never treated as zero. Coverage is incomplete outside the seeded Texas and Florida records.
      </p>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="text-base font-semibold">Coverage by city</h2>
          <ul className="mt-3 space-y-1 text-sm">
            {byCity.map(([city, count]) => (
              <li key={city} className="flex justify-between gap-3">
                <span>{city}</span>
                <span className="tabular-nums text-muted-foreground">{count}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-4">
          <h2 className="text-base font-semibold">Coverage by category</h2>
          <ul className="mt-3 space-y-1 text-sm">
            {byCategory.map(([category, count]) => (
              <li key={category} className="flex justify-between gap-3">
                <span>{category}</span>
                <span className="tabular-nums text-muted-foreground">{count}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold">Highest CSS intervals</h2>
            <button type="button" className="text-sm text-link" onClick={() => onOpenTab("competitors")}>
              View competitors
            </button>
          </div>
          <Table>
            <THead>
              <tr className="border-b border-border">
                <SortableTh label="Competitor" column="name" sortKey={sortKey} direction={direction} onSort={toggleSort} />
                <SortableTh label="Facility" column="facility" sortKey={sortKey} direction={direction} onSort={toggleSort} />
                <SortableTh label="CSS" column="css" sortKey={sortKey} direction={direction} onSort={toggleSort} numeric />
              </tr>
            </THead>
            <tbody>
              {threats.map((item) => (
                <tr key={`${item.name}-${item.facility}`} className="border-b border-border last:border-b-0">
                  <Td>{item.name}</Td>
                  <Td>{item.facility}</Td>
                  <Td numeric>{formatScore(item.css.css, item.css.cssMin, item.css.cssMax)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold">Pending reviews</h2>
            <button type="button" className="text-sm text-link" onClick={() => onOpenTab("review")}>
              Open queue
            </button>
          </div>
          <ul className="space-y-2">
            {openTasks.slice(0, 7).map((task) => (
              <li key={task.id} className="rounded-[var(--radius-card)] border border-border bg-card p-3">
                <div className="flex items-center gap-2">
                  <Badge tone={task.severity === "high" ? "error" : "warning"}>{task.severity}</Badge>
                  <p className="text-sm font-medium">{task.title}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
