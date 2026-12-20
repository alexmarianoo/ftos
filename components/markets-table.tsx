"use client";

import { useMemo, useState } from "react";
import { TABLE_PAGE_SIZE, TablePager } from "@/components/table-pager";
import { EmptyState, Field, Input, Select } from "@/components/ui";
import { US_STATES } from "@/lib/constants";
import { formatNumber, formatUsd, toNumber } from "@/lib/format";
import type { MarketRow, MarketScore } from "@/lib/types";

function scoreOf(row: MarketRow): MarketScore | null {
  if (!row.market_scores) return null;
  return Array.isArray(row.market_scores)
    ? (row.market_scores[0] ?? null)
    : row.market_scores;
}

export function MarketsTable({ markets }: { markets: MarketRow[] }) {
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
    <div className="space-y-4">
      <div className="grid gap-3 rounded-[var(--radius-card)] border border-border bg-card p-4 md:grid-cols-3">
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

      <div className="overflow-x-auto rounded-[var(--radius-card)] border border-border bg-card">
        <table className="min-w-full text-left text-sm">
          <thead className="text-xs font-medium text-muted-foreground">
            <tr>
              <th className="px-3 py-3">#</th>
              <th className="px-3 py-3">City</th>
              <th className="px-3 py-3">Population</th>
              <th className="px-3 py-3">Per capita income</th>
              <th className="px-3 py-3">Household income</th>
              <th className="px-3 py-3">Facilities</th>
              <th className="px-3 py-3">Courts</th>
              <th className="px-3 py-3">People / court</th>
              <th className="px-3 py-3">Score</th>
            </tr>
          </thead>
          <tbody>
            {paged.map((row, index) => {
              const score = scoreOf(row);
              const rank = (currentPage - 1) * TABLE_PAGE_SIZE + index + 1;
              return (
                <tr key={row.id} className="border-t border-border">
                  <td className="px-3 py-3 tabular-nums text-muted-foreground">{rank}</td>
                  <td className="px-3 py-3">
                    <p className="font-medium">
                      {row.name}, {row.state_code}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {row.county_name ?? "—"}
                    </p>
                  </td>
                  <td className="px-3 py-3">{formatNumber(row.population)}</td>
                  <td className="px-3 py-3">{formatUsd(row.per_capita_income)}</td>
                  <td className="px-3 py-3">{formatUsd(row.median_household_income)}</td>
                  <td className="px-3 py-3">{formatNumber(score?.total_facilities)}</td>
                  <td className="px-3 py-3">{formatNumber(score?.total_courts)}</td>
                  <td className="px-3 py-3">{formatNumber(score?.people_per_court, 1)}</td>
                  <td className="px-3 py-3 font-semibold tabular-nums text-foreground">
                    {formatNumber(score?.opportunity_score, 2)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <TablePager
          page={currentPage}
          total={ranked.length}
          onPageChange={setPage}
        />
      </div>
    </div>
  );
}
