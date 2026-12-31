"use client";

import { useMemo, useState, useTransition } from "react";
import { CiCompetitorSheet } from "@/components/ci/ci-competitor-sheet";
import { SortableTh } from "@/components/sortable-th";
import { TABLE_PAGE_SIZE, TablePager } from "@/components/table-pager";
import {
  Badge,
  Button,
  Field,
  Input,
  Select,
  Sheet,
  Table,
  Td,
  Textarea,
  THead,
} from "@/components/ui";
import { upsertCompetitor } from "@/lib/ci/actions";
import { scoreSnapshotCompetitors } from "@/lib/ci/analyze";
import { formatScore } from "@/lib/ci/format";
import type { CiCompetitor, CiSnapshot } from "@/lib/ci/types";
import { formatNumber } from "@/lib/format";
import { sortRows, type SortValue } from "@/lib/table-sort";
import { useTableSort } from "@/lib/use-table-sort";

export function CiCompetitorsTab({ snapshot }: { snapshot: CiSnapshot }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<CiCompetitor | null>(null);
  const [adding, setAdding] = useState(false);
  const scored = useMemo(() => scoreSnapshotCompetitors(snapshot), [snapshot]);
  const { sortKey, direction, toggleSort } = useTableSort<
    "name" | "category" | "facilities" | "css" | "dcs" | "status"
  >();

  const filtered = scored.filter((item) => {
    const haystack = `${item.competitor.name} ${item.competitor.category ?? ""} ${item.competitor.types.join(" ")}`.toLowerCase();
    if (query && !haystack.includes(query.toLowerCase())) return false;
    if (category && item.competitor.category !== category) return false;
    return true;
  });
  const rows = sortKey
    ? sortRows(filtered, (item) => {
        const first = item.scoredFacilities[0]?.score;
        const values: Record<string, SortValue> = {
          name: item.competitor.name,
          category: item.competitor.category,
          facilities: item.facilities.length,
          css: first?.css.css ?? first?.css.cssMax ?? null,
          dcs: first?.dcs.dcs ?? null,
          status: item.competitor.status,
        };
        return values[sortKey] ?? null;
      }, direction)
    : filtered;
  const pageCount = Math.max(1, Math.ceil(rows.length / TABLE_PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const paged = rows.slice((currentPage - 1) * TABLE_PAGE_SIZE, currentPage * TABLE_PAGE_SIZE);
  const categories = [...new Set(snapshot.competitors.map((item) => item.category).filter(Boolean))];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
        <div className="grid flex-1 gap-3 sm:grid-cols-2">
          <Field label="Search">
            <Input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Name, category, type…" />
          </Field>
          <Field label="Category">
            <Select value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}>
              <option value="">All</option>
              {categories.map((item) => (
                <option key={item} value={item ?? ""}>{item}</option>
              ))}
            </Select>
          </Field>
        </div>
        <Button type="button" onClick={() => setAdding(true)}>Add competitor</Button>
      </div>
      <div className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-card">
        <Table bare>
          <THead>
            <tr className="border-b border-border">
              <SortableTh label="Competitor" column="name" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} />
              <SortableTh label="Category" column="category" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} />
              <SortableTh label="Facilities" column="facilities" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} numeric />
              <SortableTh label="CSS" column="css" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} numeric />
              <SortableTh label="DCS" column="dcs" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} numeric />
              <SortableTh label="Status" column="status" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} />
            </tr>
          </THead>
          <tbody>
            {paged.map((item) => {
              const first = item.scoredFacilities[0]?.score;
              return (
                <tr key={item.competitor.id} className="border-t border-border hover:bg-accent">
                  <Td>
                    <button type="button" className="text-left font-medium text-link" onClick={() => setSelected(item.competitor)}>
                      {item.competitor.name}
                    </button>
                    <p className="text-xs text-muted-foreground">{item.competitor.entity_kind}</p>
                  </Td>
                  <Td>{item.competitor.category ?? "—"}</Td>
                  <Td numeric>{formatNumber(item.facilities.length)}</Td>
                  <Td numeric>{first ? formatScore(first.css.css, first.css.cssMin, first.css.cssMax) : "—"}</Td>
                  <Td numeric>{first ? formatNumber(first.dcs.dcs, 1) : "—"}</Td>
                  <Td>
                    <Badge tone={item.competitor.status === "active" ? "success" : "neutral"}>
                      {item.competitor.status}
                    </Badge>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
        <TablePager page={currentPage} total={rows.length} onPageChange={setPage} />
      </div>
      {selected ? (
        <CiCompetitorSheet
          competitor={selected}
          snapshot={snapshot}
          onClose={() => setSelected(null)}
        />
      ) : null}
      {adding ? <AddCompetitorSheet onClose={() => setAdding(false)} /> : null}
    </div>
  );
}

function AddCompetitorSheet({ onClose }: { onClose: () => void }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <Sheet title="Add competitor" onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          startTransition(async () => {
            const result = await upsertCompetitor({
              name: String(form.get("name") ?? ""),
              legalName: String(form.get("legal_name") ?? ""),
              category: String(form.get("category") ?? ""),
              website: String(form.get("website") ?? ""),
              notes: String(form.get("notes") ?? ""),
            });
            setError(result.error);
            if (!result.error) onClose();
          });
        }}
      >
        <Field label="Name"><Input name="name" required /></Field>
        <Field label="Legal name"><Input name="legal_name" /></Field>
        <Field label="Category"><Input name="category" placeholder="T01" /></Field>
        <Field label="Website"><Input name="website" /></Field>
        <Field label="Notes"><Textarea name="notes" rows={3} /></Field>
        {error ? <p className="text-sm text-error-fg" role="alert">{error}</p> : null}
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save competitor"}</Button>
      </form>
    </Sheet>
  );
}
