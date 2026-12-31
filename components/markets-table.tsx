"use client";

import { useMemo, useState } from "react";
import { TABLE_PAGE_SIZE, TablePager } from "@/components/table-pager";
import { EmptyState, Field, Input, Select, Table, Td, Th, THead } from "@/components/ui";
import { US_STATES } from "@/lib/constants";
import type { UstaSchoolFacility } from "@/lib/client-queries";
import { formatNumber, formatUsd, toNumber } from "@/lib/format";
import type { MarketRow, MarketScoreSummary } from "@/lib/types";

function scoreOf(row: MarketRow): MarketScoreSummary | null {
  if (!row.market_scores) return null;
  return Array.isArray(row.market_scores)
    ? (row.market_scores[0] ?? null)
    : row.market_scores;
}

export function MarketsTable({
  markets,
  schoolFacilities,
  mappedCompetitorsByCity = {},
}: {
  markets: MarketRow[];
  schoolFacilities: UstaSchoolFacility[];
  mappedCompetitorsByCity?: Record<string, number>;
}) {
  const [query, setQuery] = useState("");
  const [state, setState] = useState("");
  const [minIncome, setMinIncome] = useState("");
  const [page, setPage] = useState(1);

  const ranked = useMemo(() => {
    const min = toNumber(minIncome);
    return markets
      .filter((row) => {
        if (state && row.state_code !== state) return false;
        if (query && !row.name.toLowerCase().includes(query.toLowerCase())) {
          return false;
        }
        if (min != null) {
          const income = toNumber(row.per_capita_income);
          if (income == null || income < min) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const scoreA = toNumber(scoreOf(a)?.opportunity_score) ?? -1;
        const scoreB = toNumber(scoreOf(b)?.opportunity_score) ?? -1;
        return scoreB - scoreA;
      });
  }, [markets, query, state, minIncome]);

  const schoolTotals = useMemo(() => {
    return schoolFacilities.reduce(
      (totals, facility) => {
        if (state && facility.state_code !== state) return totals;
        totals.facilities += 1;
        totals.courts += facility.court_count ?? 0;
        return totals;
      },
      { facilities: 0, courts: 0 },
    );
  }, [schoolFacilities, state]);

  const pageCount = Math.max(1, Math.ceil(ranked.length / TABLE_PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const paged = ranked.slice(
    (currentPage - 1) * TABLE_PAGE_SIZE,
    currentPage * TABLE_PAGE_SIZE,
  );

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
      <div className="rounded-[var(--radius-card)] border border-border bg-card px-4 py-3">
        <p className="text-xs font-medium text-muted-foreground">
          USTA school courts
        </p>
        <p className="mt-1 text-sm text-foreground">
          <span className="font-semibold tabular-nums">
            {formatNumber(schoolTotals.courts)}
          </span>{" "}
          courts across{" "}
          <span className="font-semibold tabular-nums">
            {formatNumber(schoolTotals.facilities)}
          </span>{" "}
          facilities
          {state ? ` in ${state}` : ""}
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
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
        <Field label="Minimum per capita income (USD)">
          <Input
            type="number"
            value={minIncome}
            onChange={(event) => {
              setMinIncome(event.target.value);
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
              <Th>City</Th>
              <Th numeric>Population</Th>
              <Th numeric>Per capita income</Th>
              <Th numeric>Household income</Th>
              <Th numeric>Facilities</Th>
              <Th numeric>Courts</Th>
              <Th numeric>People / court</Th>
              <Th numeric>Score</Th>
              <Th numeric>Mapped Competitors</Th>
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
                  <Td numeric>{formatNumber(mappedCompetitorsByCity[row.id] ?? 0)}</Td>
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
