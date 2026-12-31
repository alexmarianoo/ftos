"use client";

import { useMemo, useState, useTransition } from "react";
import { createManualFacility } from "@/app/actions";
import { ExportCsvButton } from "@/components/export-csv-button";
import { SortableTh } from "@/components/sortable-th";
import { TotalsCards } from "@/components/totals-cards";
import { TABLE_PAGE_SIZE, TablePager } from "@/components/table-pager";
import {
  Badge,
  Button,
  EmptyState,
  Field,
  Input,
  Select,
  Sheet,
  Table,
  Td,
  THead,
} from "@/components/ui";
import {
  FACILITY_SOURCE_LABELS,
  US_STATES,
} from "@/lib/constants";
import {
  peoplePerCourt,
  populationForStates,
  SEARCH_POPULATION_HINT,
  sumCourtCounts,
} from "@/lib/facility-totals";
import {
  loadCountyByCityId,
  loadFacilitiesForExport,
} from "@/lib/client-queries";
import { csvFilename, downloadCsv, toCsv } from "@/lib/csv-export";
import { formatNumber, safeHttpUrl, toNumber } from "@/lib/format";
import { sortRows, type SortValue } from "@/lib/table-sort";
import { useTableSort } from "@/lib/use-table-sort";
import type { FacilitySource, FacilityTableRow } from "@/lib/types";

type FacilitySortKey =
  | "name"
  | "source"
  | "type"
  | "location"
  | "courts"
  | "indoorOutdoor"
  | "surface"
  | "lights"
  | "access";

function facilitySortValue(row: FacilityTableRow, key: FacilitySortKey): SortValue {
  switch (key) {
    case "name":
      return row.name;
    case "source":
      return row.source;
    case "type":
      return row.facility_type;
    case "location":
      return `${row.city ?? ""} ${row.state_code ?? ""}`.trim();
    case "courts":
      return row.court_count;
    case "indoorOutdoor":
      return row.indoor_courts == null && row.outdoor_courts == null
        ? null
        : (row.indoor_courts ?? 0) + (row.outdoor_courts ?? 0);
    case "surface":
      return row.surface_types?.join(", ") || null;
    case "lights":
      return row.has_lights;
    case "access":
      return row.is_public;
  }
}

export function FacilitiesTable({
  facilities,
  populationByState,
}: {
  facilities: FacilityTableRow[];
  populationByState: Record<string, number>;
}) {
  const [query, setQuery] = useState("");
  const [state, setState] = useState("");
  const [facilityType, setFacilityType] = useState("");
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const { sortKey, direction, toggleSort } = useTableSort<FacilitySortKey>(
    "name",
    "asc",
  );

  const facilityTypes = useMemo(() => {
    const types = new Set<string>();
    let hasMissing = false;
    for (const item of facilities) {
      if (item.facility_type) types.add(item.facility_type);
      else hasMissing = true;
    }
    return {
      values: [...types].sort((a, b) => a.localeCompare(b, "en")),
      hasMissing,
    };
  }, [facilities]);

  const filtered = useMemo(() => {
    return facilities.filter((item) => {
      const haystack = `${item.name} ${item.city ?? ""} ${item.address ?? ""}`.toLowerCase();
      if (query && !haystack.includes(query.toLowerCase())) return false;
      if (state && item.state_code !== state) return false;
      if (facilityType === "__missing__" && item.facility_type) return false;
      if (
        facilityType &&
        facilityType !== "__missing__" &&
        item.facility_type !== facilityType
      ) {
        return false;
      }
      return true;
    });
  }, [facilities, query, state, facilityType]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    return sortRows(filtered, (row) => facilitySortValue(row, sortKey), direction);
  }, [filtered, sortKey, direction]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / TABLE_PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const paged = sorted.slice(
    (currentPage - 1) * TABLE_PAGE_SIZE,
    currentPage * TABLE_PAGE_SIZE,
  );

  const courts = sumCourtCounts(filtered);
  const searchActive = query.length > 0;
  const people = searchActive
    ? null
    : peoplePerCourt(populationForStates(populationByState, state), courts);

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <ExportCsvButton
          onExport={async () => {
            const [rows, counties] = await Promise.all([
              loadFacilitiesForExport(),
              loadCountyByCityId(),
            ]);
            const matching = rows.filter((item) => {
              const haystack = `${item.name} ${item.city ?? ""} ${item.address ?? ""}`.toLowerCase();
              if (query && !haystack.includes(query.toLowerCase())) return false;
              if (state && item.state_code !== state) return false;
              if (facilityType === "__missing__" && item.facility_type) return false;
              if (
                facilityType &&
                facilityType !== "__missing__" &&
                item.facility_type !== facilityType
              ) {
                return false;
              }
              return true;
            });
            const ordered = sortKey
              ? sortRows(matching, (row) => facilitySortValue(row, sortKey), direction)
              : matching;
            downloadCsv(
              csvFilename("tennis-courts"),
              toCsv(
                [
                  "ID",
                  "Facility",
                  "Source",
                  "Type",
                  "City",
                  "State",
                  "County",
                  "Address",
                  "Courts",
                  "Indoor courts",
                  "Outdoor courts",
                  "Surface",
                  "Lights",
                  "Access",
                ],
                ordered.map((row) => [
                  row.id,
                  row.name,
                  row.source,
                  row.facility_type,
                  row.city,
                  row.state_code,
                  row.city_id ? counties[row.city_id] ?? null : null,
                  row.address,
                  row.court_count,
                  row.indoor_courts,
                  row.outdoor_courts,
                  row.surface_types?.join(", ") || null,
                  row.has_lights == null ? null : row.has_lights ? "Yes" : "No",
                  row.is_public == null ? null : row.is_public ? "Public" : "Private",
                ]),
              ),
            );
          }}
        />
      </div>
      <TotalsCards
        facilities={filtered.length}
        courts={courts}
        peoplePerCourt={people}
        peopleDigits={0}
        peopleHint={searchActive ? SEARCH_POPULATION_HINT : undefined}
      />
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="min-w-[12rem] flex-1">
            <Field label="Search">
              <Input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                placeholder="Name, city…"
              />
            </Field>
          </div>
          <div className="w-full sm:w-28">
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
          </div>
          <div className="w-full sm:w-52">
          <Field label="Type">
            <Select
              value={facilityType}
              onChange={(event) => {
                setFacilityType(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All</option>
              {facilityTypes.values.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
              {facilityTypes.hasMissing ? (
                <option value="__missing__">—</option>
              ) : null}
            </Select>
          </Field>
          </div>
        </div>
        <Button type="button" onClick={() => setOpen(true)}>
          Add court
        </Button>
      </div>

      {message ? (
        <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
          {message}
        </p>
      ) : null}

      {facilities.length === 0 ? (
        <EmptyState
          title="No tennis facilities yet"
          description="The tennis_facilities table is empty. Data arrives from USTA syncs and manual entries."
          hint="Run the Census and USTA sync agents or scripts. Each run should record a row in agent_runs via POST /api/ingest/runs. You can also add a facility manually."
        />
      ) : (
        <div className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-card">
          <Table bare>
            <THead>
              <tr className="border-b border-border">
                <SortableTh label="Facility" column="name" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} />
                <SortableTh label="Source" column="source" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} />
                <SortableTh label="Type" column="type" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} />
                <SortableTh label="Location" column="location" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} />
                <SortableTh label="Courts" column="courts" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} numeric />
                <SortableTh label="Indoor / outdoor" column="indoorOutdoor" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} numeric />
                <SortableTh label="Surface" column="surface" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} />
                <SortableTh label="Lights" column="lights" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} />
                <SortableTh label="Access" column="access" sortKey={sortKey} direction={direction} onSort={(column) => { toggleSort(column); setPage(1); }} />
              </tr>
            </THead>
            <tbody>
              {paged.map((facility) => {
                const href = safeHttpUrl(facility.website);
                return (
                  <tr key={facility.id} className="border-t border-border hover:bg-accent">
                    <Td>
                      <p className="font-medium text-foreground">{facility.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {facility.facility_type ?? "—"}
                      </p>
                      {href ? (
                        <a
                          href={href}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-link underline"
                        >
                          Website
                        </a>
                      ) : null}
                    </Td>
                    <Td>
                      <Badge tone={facility.source === "usta" ? "info" : "neutral"}>
                        {FACILITY_SOURCE_LABELS[facility.source as FacilitySource] ??
                          facility.source}
                      </Badge>
                    </Td>
                    <Td>{facility.facility_type ?? "—"}</Td>
                    <Td>
                      {facility.city ?? "—"}, {facility.state_code ?? "—"}
                      <p className="text-xs text-muted-foreground">{facility.address ?? "—"}</p>
                    </Td>
                    <Td numeric>{formatNumber(facility.court_count)}</Td>
                    <Td numeric>
                      {formatNumber(facility.indoor_courts)} / {formatNumber(facility.outdoor_courts)}
                    </Td>
                    <Td>{facility.surface_types?.join(", ") || "—"}</Td>
                    <Td>
                      {facility.has_lights == null ? "—" : facility.has_lights ? "Yes" : "No"}
                    </Td>
                    <Td>
                      {facility.is_public == null
                        ? "—"
                        : facility.is_public
                          ? "Public"
                          : "Private"}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          <TablePager
            page={currentPage}
            total={sorted.length}
            onPageChange={setPage}
          />
        </div>
      )}

      {open ? (
        <ManualFacilityDrawer
          onClose={() => setOpen(false)}
          onSaved={(error) => {
            setMessage(error);
            if (!error) setOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}

function ManualFacilityDrawer({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: (error: string | null) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <Sheet title="New facility" onClose={onClose}>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const lights = String(form.get("has_lights") ?? "");
            const access = String(form.get("is_public") ?? "");
            startTransition(async () => {
              const result = await createManualFacility({
                name: String(form.get("name") ?? ""),
                facility_type: String(form.get("facility_type") ?? ""),
                address: String(form.get("address") ?? ""),
                city: String(form.get("city") ?? ""),
                state_code: String(form.get("state_code") ?? ""),
                zip_code: String(form.get("zip_code") ?? ""),
                court_count: toNumber(String(form.get("court_count") ?? "")),
                indoor_courts: toNumber(String(form.get("indoor_courts") ?? "")),
                outdoor_courts: toNumber(String(form.get("outdoor_courts") ?? "")),
                surface_types: String(form.get("surface_types") ?? ""),
                has_lights: lights === "" ? null : lights === "yes",
                is_public: access === "" ? null : access === "yes",
                website: String(form.get("website") ?? ""),
                phone: String(form.get("phone") ?? ""),
                latitude: toNumber(String(form.get("latitude") ?? "")) ?? Number.NaN,
                longitude: toNumber(String(form.get("longitude") ?? "")) ?? Number.NaN,
              });
              setError(result.error);
              onSaved(result.error);
            });
          }}
        >
          <Field label="Name">
            <Input name="name" required />
          </Field>
          <Field label="Type">
            <Input name="facility_type" placeholder="club, park, school…" />
          </Field>
          <Field label="Address">
            <Input name="address" />
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="City">
              <Input name="city" />
            </Field>
            <Field label="State">
              <Select name="state_code" defaultValue="TX">
                {US_STATES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.code}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="ZIP">
              <Input name="zip_code" />
            </Field>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Courts">
              <Input name="court_count" type="number" />
            </Field>
            <Field label="Indoor">
              <Input name="indoor_courts" type="number" />
            </Field>
            <Field label="Outdoor">
              <Input name="outdoor_courts" type="number" />
            </Field>
          </div>
          <Field label="Surfaces (comma-separated)">
            <Input name="surface_types" placeholder="hard, clay" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Lights">
              <Select name="has_lights" defaultValue="">
                <option value="">Not specified</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </Select>
            </Field>
            <Field label="Access">
              <Select name="is_public" defaultValue="">
                <option value="">Not specified</option>
                <option value="yes">Public</option>
                <option value="no">Private</option>
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Latitude">
              <Input name="latitude" type="number" step="any" required />
            </Field>
            <Field label="Longitude">
              <Input name="longitude" type="number" step="any" required />
            </Field>
          </div>
          <Field label="Website">
            <Input name="website" />
          </Field>
          <Field label="Phone">
            <Input name="phone" />
          </Field>
          {error ? <p className="text-sm text-error-fg">{error}</p> : null}
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save facility"}
          </Button>
        </form>
    </Sheet>
  );
}
