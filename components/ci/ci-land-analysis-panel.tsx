"use client";

import { useEffect, useMemo, useState } from "react";
import { SortableTh } from "@/components/sortable-th";
import { Button, Field, MissingValue, Select, Table, Td, Th, THead } from "@/components/ui";
import { sortRows, type SortValue } from "@/lib/table-sort";
import { useTableSort } from "@/lib/use-table-sort";
import { analyzeListing } from "@/lib/ci/analyze";
import { loadCiSnapshot } from "@/lib/ci/client-queries";
import { downloadTextFile, toCsv } from "@/lib/ci/export";
import { formatScore } from "@/lib/ci/format";
import type { CiSnapshot } from "@/lib/ci/types";
import { formatNumber, formatUsdPrecise } from "@/lib/format";
import type { ListingTableRow } from "@/lib/types";

export function CiLandAnalysisPanel({ listing }: { listing: ListingTableRow }) {
  const [snapshot, setSnapshot] = useState<CiSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [radius, setRadius] = useState(3);
  const { sortKey, direction, toggleSort } = useTableSort<
    "facility" | "miles" | "cts" | "dcs" | "ece"
  >("miles", "asc");

  useEffect(() => {
    let cancelled = false;
    loadCiSnapshot()
      .then((data) => {
        if (!cancelled) setSnapshot(data);
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : "Could not load competitive data.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const analysis = useMemo(() => {
    if (!snapshot) return null;
    return analyzeListing(listing, snapshot, radius);
  }, [listing, radius, snapshot]);

  if (error) return <p className="text-sm text-error-fg">{error}</p>;
  if (!snapshot || !analysis) {
    return <p className="text-sm text-muted-foreground">Loading competitive analysis…</p>;
  }

  const nearby = sortKey
    ? sortRows(analysis.nearby, (item) => {
        const values: Record<string, SortValue> = {
          facility: item.facility.name,
          miles: item.distance,
          cts: item.score?.cts.cts ?? item.score?.cts.ctsMax ?? null,
          dcs: item.score?.dcs.dcs ?? null,
          ece: item.score?.ece.ece ?? null,
        };
        return values[sortKey] ?? null;
      }, direction)
    : analysis.nearby;

  const exportRows = nearby.map((item) => ({
    facility: item.facility.name,
    operators: item.operators.map((operator) => operator.name).join("; "),
    straight_line_miles: item.distance,
    drive_time: "N/A — no routing API",
    css: item.score?.css.css ?? null,
    css_min: item.score?.css.cssMin ?? null,
    css_max: item.score?.css.cssMax ?? null,
    cts: item.score?.cts.cts ?? null,
    dcs: item.score?.dcs.dcs ?? null,
    ece: item.score?.ece.ece ?? null,
  }));

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold">Competitive Analysis</h3>
      <Field label="Radius">
        <Select value={String(radius)} onChange={(event) => setRadius(Number(event.target.value))}>
          {[1, 3, 5, 10].map((value) => (
            <option key={value} value={value}>{value} mi</option>
          ))}
        </Select>
      </Field>
      <p className="text-xs text-muted-foreground">
        Distances are straight-line miles. Drive time: N/A — no routing API. Unmapped facilities: {analysis.unmapped.length}.
      </p>
      <div className="grid grid-cols-2 gap-2 text-sm">
        <p>Nearby facilities: {formatNumber(analysis.nearby.length)}</p>
        <p>ACE: {analysis.ace.ace == null ? `[${formatNumber(analysis.ace.aceMin, 1)}, ${formatNumber(analysis.ace.aceMax, 1)}]` : formatNumber(analysis.ace.ace, 1)}</p>
      </div>
      <Table>
        <THead>
          <tr className="border-b border-border">
            <SortableTh label="Facility" column="facility" sortKey={sortKey} direction={direction} onSort={toggleSort} />
            <SortableTh label="Miles" column="miles" sortKey={sortKey} direction={direction} onSort={toggleSort} numeric />
            <Th>Drive time</Th>
            <SortableTh label="CTS" column="cts" sortKey={sortKey} direction={direction} onSort={toggleSort} numeric />
            <SortableTh label="DCS" column="dcs" sortKey={sortKey} direction={direction} onSort={toggleSort} numeric />
            <SortableTh label="ECE" column="ece" sortKey={sortKey} direction={direction} onSort={toggleSort} numeric />
          </tr>
        </THead>
        <tbody>
          {nearby.map((item) => (
            <tr key={item.facility.id} className="border-b border-border last:border-b-0">
              <Td>
                <p className="font-medium">{item.facility.name}</p>
                <p className="text-xs text-muted-foreground">
                  {item.operators.map((operator) => operator.name).join(", ")}
                </p>
                <p className="text-xs text-muted-foreground">
                  Offers: {item.offers.length} · Memberships: {snapshot.memberships.filter((membership) => membership.facility_id === item.facility.id || item.operators.some((operator) => operator.id === membership.competitor_id)).length}
                </p>
              </Td>
              <Td numeric>{item.distance == null ? <MissingValue /> : `${formatNumber(item.distance, 2)} straight-line mi`}</Td>
              <Td>N/A — no routing API</Td>
              <Td numeric>{item.score ? formatScore(item.score.cts.cts, item.score.cts.ctsMin, item.score.cts.ctsMax) : "—"}</Td>
              <Td numeric>{item.score ? formatNumber(item.score.dcs.dcs, 1) : "—"}</Td>
              <Td numeric>{item.score?.ece.ece == null ? <MissingValue /> : formatNumber(item.score.ece.ece, 1)}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
      {analysis.reviews.length > 0 ? (
        <div>
          <h4 className="text-sm font-semibold">Open Data Review items</h4>
          <ul className="mt-2 space-y-1 text-sm">
            {analysis.reviews.map((task) => (
              <li key={task.id}>{task.title}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={() =>
            downloadTextFile(
              `competitive-snapshot-${listing.id}.json`,
              JSON.stringify({ listing, radius, nearby: exportRows }, null, 2),
              "application/json",
            )
          }
        >
          Export JSON
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() =>
            downloadTextFile(
              `competitive-snapshot-${listing.id}.csv`,
              toCsv(exportRows),
              "text/csv",
            )
          }
        >
          Export CSV
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Nearby advertised prices stay in the source tables. Example monthly Fast Tennis baseline remains M1 {formatUsdPrecise(129)} and M2 {formatUsdPrecise(219)}.
      </p>
    </div>
  );
}
