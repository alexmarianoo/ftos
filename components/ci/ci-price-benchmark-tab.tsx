"use client";

import { useMemo, useState } from "react";
import { SortableTh } from "@/components/sortable-th";
import { TABLE_PAGE_SIZE, TablePager } from "@/components/table-pager";
import { Field, Input, MissingValue, Select, Table, Td, THead } from "@/components/ui";
import { activeScoreConfig } from "@/lib/ci/analyze";
import { costRatio, monthlyEquivalent, priceScoreFromRatio } from "@/lib/ci/scoring";
import { offerToPriceInput } from "@/lib/ci/scoring/from-records";
import type { CiSnapshot } from "@/lib/ci/types";
import { formatNumber, formatUsdPrecise, safeHttpUrl } from "@/lib/format";
import { sortRows, type SortValue } from "@/lib/table-sort";
import { useTableSort } from "@/lib/use-table-sort";

export function CiPriceBenchmarkTab({ snapshot }: { snapshot: CiSnapshot }) {
  const config = activeScoreConfig(snapshot);
  const [competitorId, setCompetitorId] = useState("");
  const [city, setCity] = useState("");
  const [audience, setAudience] = useState("");
  const [modality, setModality] = useState("");
  const [evidence, setEvidence] = useState("");
  const [page, setPage] = useState(1);
  const { sortKey, direction, toggleSort } = useTableSort<
    | "offer"
    | "competitor"
    | "city"
    | "advertised"
    | "monthly"
    | "ratio"
    | "priceScore"
    | "evidence"
    | "asOf"
    | "source"
  >();

  const filtered = useMemo(() => {
    return snapshot.offers
      .map((offer) => {
        const competitor = snapshot.competitors.find((item) => item.id === offer.competitor_id);
        const facility = snapshot.facilities.find((item) => item.id === offer.facility_id);
        const source = snapshot.sources.find((item) => item.id === offer.source_id);
        const normalized = monthlyEquivalent(offerToPriceInput(offer));
        const baseline =
          offer.is_comparable_m2 && !offer.is_comparable_m1
            ? config.fastTennis.m2MonthlyUsd
            : config.fastTennis.m1MonthlyUsd;
        const ratio = costRatio(normalized, baseline);
        return { offer, competitor, facility, source, normalized, ratio, priceScore: priceScoreFromRatio(ratio) };
      })
      .filter((row) => {
        if (competitorId && row.offer.competitor_id !== competitorId) return false;
        if (city && !(row.facility?.postal_city ?? "").toLowerCase().includes(city.toLowerCase())) return false;
        if (audience && !(row.offer.audience ?? "").toLowerCase().includes(audience.toLowerCase())) return false;
        if (modality && row.offer.lesson_type !== modality) return false;
        if (evidence && row.offer.evidence_status !== evidence) return false;
        return true;
      });
  }, [audience, city, competitorId, config, evidence, modality, snapshot]);

  const rows = useMemo(() => {
    if (!sortKey) return filtered;
    return sortRows(filtered, (row) => {
      const values: Record<string, SortValue> = {
        offer: row.offer.offer_name,
        competitor: row.competitor?.name ?? null,
        city: row.facility?.postal_city ?? null,
        advertised: row.offer.regular_price,
        monthly: row.normalized,
        ratio: row.ratio,
        priceScore: row.priceScore,
        evidence: row.offer.evidence_status,
        asOf: row.offer.as_of_date,
        source: row.source?.url ?? null,
      };
      return values[sortKey] ?? null;
    }, direction);
  }, [filtered, sortKey, direction]);

  const pageCount = Math.max(1, Math.ceil(rows.length / TABLE_PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const paged = rows.slice((currentPage - 1) * TABLE_PAGE_SIZE, currentPage * TABLE_PAGE_SIZE);

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Fast Tennis baseline: M1 {formatUsdPrecise(config.fastTennis.m1MonthlyUsd)}/mo (1x/week) and M2 {formatUsdPrecise(config.fastTennis.m2MonthlyUsd)}/mo (2x/week), 75/25 mix. Tennis for Everyone, not boutique-only. Unknown prices stay blank.
      </p>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        <Field label="Competitor">
          <Select value={competitorId} onChange={(event) => { setCompetitorId(event.target.value); setPage(1); }}>
            <option value="">All</option>
            {snapshot.competitors.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </Select>
        </Field>
        <Field label="City">
          <Input value={city} onChange={(event) => { setCity(event.target.value); setPage(1); }} />
        </Field>
        <Field label="Audience">
          <Input value={audience} onChange={(event) => { setAudience(event.target.value); setPage(1); }} />
        </Field>
        <Field label="Modality">
          <Select value={modality} onChange={(event) => { setModality(event.target.value); setPage(1); }}>
            <option value="">All</option>
            {["group", "semi_private", "private", "camp", "court_rental", "other"].map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </Select>
        </Field>
        <Field label="Evidence status">
          <Select value={evidence} onChange={(event) => { setEvidence(event.target.value); setPage(1); }}>
            <option value="">All</option>
            {["reported", "historical", "inferred", "derived", "conflicting"].map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-card">
        <Table bare>
          <THead>
            <tr className="border-b border-border">
              <SortableTh label="Offer" column="offer" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} />
              <SortableTh label="Competitor" column="competitor" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} />
              <SortableTh label="City" column="city" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} />
              <SortableTh label="Advertised" column="advertised" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} numeric />
              <SortableTh label="Effective monthly" column="monthly" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} numeric />
              <SortableTh label="Cost ratio" column="ratio" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} numeric />
              <SortableTh label="Price score" column="priceScore" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} numeric />
              <SortableTh label="Evidence" column="evidence" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} />
              <SortableTh label="As of" column="asOf" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} />
              <SortableTh label="Source" column="source" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} />
            </tr>
          </THead>
          <tbody>
            {paged.map((row) => {
              const href = safeHttpUrl(row.source?.url);
              return (
                <tr key={row.offer.id} className="border-t border-border">
                  <Td>
                    <p className="font-medium">{row.offer.offer_name}</p>
                    <p className="text-xs text-muted-foreground">{row.offer.lesson_type ?? "—"} · {row.offer.audience ?? "—"}</p>
                  </Td>
                  <Td>{row.competitor?.name ?? "—"}</Td>
                  <Td>{row.facility?.postal_city ?? "—"}</Td>
                  <Td numeric>{row.offer.regular_price == null ? <MissingValue /> : formatUsdPrecise(row.offer.regular_price)}</Td>
                  <Td numeric>{row.normalized == null ? <MissingValue /> : formatUsdPrecise(row.normalized)}</Td>
                  <Td numeric>{row.ratio == null ? <MissingValue /> : formatNumber(row.ratio, 2)}</Td>
                  <Td numeric>{row.priceScore == null ? <MissingValue /> : formatNumber(row.priceScore, 0)}</Td>
                  <Td>{row.offer.evidence_status}</Td>
                  <Td>{row.offer.as_of_date ?? "—"}</Td>
                  <Td>
                    {href ? (
                      <a href={href} className="text-link" target="_blank" rel="noreferrer">Source</a>
                    ) : (
                      <MissingValue />
                    )}
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
        <TablePager page={currentPage} total={rows.length} onPageChange={setPage} />
      </div>
    </div>
  );
}
