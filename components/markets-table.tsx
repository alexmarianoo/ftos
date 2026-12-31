"use client";

import { useMemo, useState } from "react";
import { SortableTh } from "@/components/sortable-th";
import { TABLE_PAGE_SIZE, TablePager } from "@/components/table-pager";
import { Badge, EmptyState, Field, Input, Select, Table, Td, Th, THead } from "@/components/ui";
import { US_STATES } from "@/lib/constants";
import { formatNumber, formatUsd, toNumber } from "@/lib/format";
import { sortRows, type SortValue } from "@/lib/table-sort";
import { useTableSort } from "@/lib/use-table-sort";
import type { MarketRow, MarketScoreSummary } from "@/lib/types";

type MarketSortKey =
  | "city"
  | "population"
  | "perCapita"
  | "household"
  | "facilities"
  | "courts"
  | "peoplePerCourt"
  | "score";

function scoreOf(row: MarketRow): MarketScoreSummary | null {
  if (!row.market_scores) return null;
  return Array.isArray(row.market_scores)
    ? (row.market_scores[0] ?? null)
    : row.market_scores;
}

function marketSortValue(row: MarketRow, key: MarketSortKey): SortValue {
  const score = scoreOf(row);
  switch (key) {
    case "city":
      return `${row.name}, ${row.state_code}`;
    case "population":
      return toNumber(row.population);
    case "perCapita":
      return toNumber(row.per_capita_income);
    case "household":
      return toNumber(row.median_household_income);
    case "facilities":
      return toNumber(score?.total_facilities);
    case "courts":
      return toNumber(score?.total_courts);
    case "peoplePerCourt":
      return toNumber(score?.people_per_court);
    case "score":
      return toNumber(score?.opportunity_score);
  }
}

function courtSourceLabel(includeOsmCourts: boolean | null) {
  if (includeOsmCourts == null) return "Court source unavailable";
  return includeOsmCourts ? "USTA + OSM (deduplicated)" : "USTA only";
}

export function MarketsTable({
  markets,
  includeOsmCourts,
}: {
  markets: MarketRow[];
  includeOsmCourts: boolean | null;
}) {
  const [query, setQuery] = useState("");
  const [state, setState] = useState("");
  const [county, setCounty] = useState("");
  const [countyQuery, setCountyQuery] = useState("");
  const [minHouseholdIncome, setMinHouseholdIncome] = useState("");
  const [page, setPage] = useState(1);
  const { sortKey, direction, toggleSort } = useTableSort<MarketSortKey>(
    "score",
    "desc",
  );

  const counties = useMemo(() => {
    const names = new Set<string>();
    for (const row of markets) {
      if (state && row.state_code !== state) continue;
      if (row.county_name) names.add(row.county_name);
    }
    const needle = countyQuery.trim().toLowerCase();
    return [...names]
      .filter((name) => !needle || name.toLowerCase().includes(needle))
      .sort((a, b) => a.localeCompare(b, "en"));
  }, [markets, state, countyQuery]);

  const filtered = useMemo(() => {
    const min = toNumber(minHouseholdIncome);
    return markets.filter((row) => {
      if (state && row.state_code !== state) return false;
      if (county && row.county_name !== county) return false;
      if (query && !row.name.toLowerCase().includes(query.toLowerCase())) {
        return false;
      }
      if (min != null) {
        const income = toNumber(row.median_household_income);
        if (income == null || income < min) return false;
      }
      return true;
    });
  }, [markets, query, state, county, minHouseholdIncome]);

  const totals = useMemo(() => {
    let facilities = 0;
    let courts = 0;
    let population = 0;
    for (const row of filtered) {
      const score = scoreOf(row);
      facilities += toNumber(score?.total_facilities) ?? 0;
      courts += toNumber(score?.total_courts) ?? 0;
      population += toNumber(row.population) ?? 0;
    }
    return {
      facilities,
      courts,
      peoplePerCourt: courts === 0 ? null : population / courts,
    };
  }, [filtered]);

  const ranked = useMemo(() => {
    if (!sortKey) return filtered;
    return sortRows(filtered, (row) => marketSortValue(row, sortKey), direction);
  }, [filtered, sortKey, direction]);

  const pageCount = Math.max(1, Math.ceil(ranked.length / TABLE_PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const paged = ranked.slice(
    (currentPage - 1) * TABLE_PAGE_SIZE,
    currentPage * TABLE_PAGE_SIZE,
  );

  function onSort(column: string) {
    toggleSort(column);
    setPage(1);
  }

  if (markets.length === 0) {
    return (
      <EmptyState
        title="No scored markets yet"
        description="The cities and market_scores tables do not have rows yet."
        hint="Census syncs populate public.cities. The scoring job then calculates people_per_court and opportunity_score in public.market_scores. Record each run in agent_runs."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-[var(--radius-card)] border border-border bg-card px-4 py-3">
          <p className="text-xs font-medium text-muted-foreground">Facilities</p>
          <p className="mt-1 text-[1.75rem] font-semibold leading-9 tracking-[-0.02em] tabular-nums">
            {formatNumber(totals.facilities)}
          </p>
        </div>
        <div className="rounded-[var(--radius-card)] border border-border bg-card px-4 py-3">
          <p className="text-xs font-medium text-muted-foreground">Courts</p>
          <p className="mt-1 text-[1.75rem] font-semibold leading-9 tracking-[-0.02em] tabular-nums">
            {formatNumber(totals.courts)}
          </p>
        </div>
        <div className="rounded-[var(--radius-card)] border border-border bg-card px-4 py-3">
          <p className="text-xs font-medium text-muted-foreground">People per Court</p>
          <p className="mt-1 text-[1.75rem] font-semibold leading-9 tracking-[-0.02em] tabular-nums">
            {totals.peoplePerCourt == null
              ? "—"
              : formatNumber(totals.peoplePerCourt, 1)}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={includeOsmCourts ? "info" : "neutral"}>
          {courtSourceLabel(includeOsmCourts)}
        </Badge>
        <p className="text-sm text-muted-foreground">
          Court counts and opportunity scores use this source. School courts are included.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Field label="City">
          <Input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Filter by name"
          />
        </Field>
        <Field label="State">
          <Select
            value={state}
            onChange={(event) => {
              setState(event.target.value);
              setCounty("");
              setCountyQuery("");
              setPage(1);
            }}
          >
            <option value="">All</option>
            {US_STATES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.code}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="County">
          <div className="space-y-2">
            <Input
              value={countyQuery}
              onChange={(event) => setCountyQuery(event.target.value)}
              placeholder="Search counties"
              aria-label="Search counties"
            />
            <Select
              value={county}
              onChange={(event) => {
                setCounty(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All</option>
              {counties.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </Select>
          </div>
        </Field>
        <Field label="Minimum household income (USD)">
          <Input
            type="number"
            value={minHouseholdIncome}
            onChange={(event) => {
              setMinHouseholdIncome(event.target.value);
              setPage(1);
            }}
          />
        </Field>
      </div>

      <div className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-card">
        <Table bare>
          <THead>
            <tr className="border-b border-border">
              <Th numeric>#</Th>
              <SortableTh label="City" column="city" sortKey={sortKey} direction={direction} onSort={onSort} />
              <SortableTh label="Population" column="population" sortKey={sortKey} direction={direction} onSort={onSort} numeric />
              <SortableTh label="Per capita income" column="perCapita" sortKey={sortKey} direction={direction} onSort={onSort} numeric />
              <SortableTh label="Household income" column="household" sortKey={sortKey} direction={direction} onSort={onSort} numeric />
              <SortableTh label="Facilities" column="facilities" sortKey={sortKey} direction={direction} onSort={onSort} numeric />
              <SortableTh label="Courts" column="courts" sortKey={sortKey} direction={direction} onSort={onSort} numeric />
              <SortableTh label="People / court" column="peoplePerCourt" sortKey={sortKey} direction={direction} onSort={onSort} numeric />
              <SortableTh label="Score" column="score" sortKey={sortKey} direction={direction} onSort={onSort} numeric />
            </tr>
          </THead>
          <tbody>
            {paged.map((row, index) => {
              const score = scoreOf(row);
              const rank = (currentPage - 1) * TABLE_PAGE_SIZE + index + 1;
              return (
                <tr key={row.id} className="border-t border-border hover:bg-accent">
                  <Td numeric className="text-muted-foreground">
                    {rank}
                  </Td>
                  <Td>
                    <p className="font-medium text-foreground">
                      {row.name}, {row.state_code}
                    </p>
                    {row.county_name ? (
                      <p className="text-xs text-muted-foreground">
                        {row.county_name}
                      </p>
                    ) : null}
                  </Td>
                  <Td numeric>{formatNumber(row.population)}</Td>
                  <Td numeric>{formatUsd(row.per_capita_income)}</Td>
                  <Td numeric>{formatUsd(row.median_household_income)}</Td>
                  <Td numeric>{formatNumber(score?.total_facilities)}</Td>
                  <Td numeric>{formatNumber(score?.total_courts)}</Td>
                  <Td numeric>{formatNumber(score?.people_per_court, 1)}</Td>
                  <Td numeric className="font-semibold text-foreground">
                    {formatNumber(score?.opportunity_score, 2)}
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
        <TablePager
          page={currentPage}
          total={ranked.length}
          onPageChange={setPage}
        />
      </div>
    </div>
  );
}
