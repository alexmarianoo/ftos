"use client";

import { useMemo, useState, useTransition } from "react";
import { createManualFacility } from "@/app/actions";
import { TABLE_PAGE_SIZE, TablePager } from "@/components/table-pager";
import { Badge, Button, EmptyState, Field, Input, Select } from "@/components/ui";
import {
  FACILITY_SOURCE_LABELS,
  FACILITY_SOURCES,
  US_STATES,
  facilityColor,
} from "@/lib/constants";
import { formatNumber, safeHttpUrl, toNumber } from "@/lib/format";
import type { FacilitySource, FacilityTableRow } from "@/lib/types";

export function FacilitiesTable({ facilities }: { facilities: FacilityTableRow[] }) {
  const [query, setQuery] = useState("");
  const [state, setState] = useState("");
  const [source, setSource] = useState("");
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    return facilities.filter((item) => {
      const haystack = `${item.name} ${item.city ?? ""} ${item.address ?? ""}`.toLowerCase();
      if (query && !haystack.includes(query.toLowerCase())) return false;
      if (state && item.state_code !== state) return false;
      if (source && item.source !== source) return false;
      return true;
    });
  }, [facilities, query, state, source]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / TABLE_PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const paged = filtered.slice(
    (currentPage - 1) * TABLE_PAGE_SIZE,
    currentPage * TABLE_PAGE_SIZE,
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-2xl border border-[var(--line)] bg-white p-4 md:grid-cols-4">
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
        <Field label="Source">
          <Select
            value={source}
            onChange={(event) => {
              setSource(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All</option>
            {FACILITY_SOURCES.map((item) => (
              <option key={item} value={item}>
                {FACILITY_SOURCE_LABELS[item]}
              </option>
            ))}
          </Select>
        </Field>
        <div className="flex items-end">
          <Button type="button" onClick={() => setOpen(true)}>
            Add court
          </Button>
        </div>
      </div>

      {message ? (
        <p className="rounded-lg bg-[var(--panel)] px-3 py-2 text-sm">{message}</p>
      ) : null}

      {facilities.length === 0 ? (
        <EmptyState
          title="No tennis facilities yet"
          description="The tennis_facilities table is empty. Data arrives from USTA and OSM syncs and manual entries."
          hint="Run the Census/USTA/OSM sync agents or scripts. Each run should record a row in agent_runs via POST /api/ingest/runs. You can also add a facility manually."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[var(--panel)] text-xs uppercase tracking-wide text-[var(--muted)]">
              <tr>
                <th className="px-3 py-3">Facility</th>
                <th className="px-3 py-3">Source</th>
                <th className="px-3 py-3">Location</th>
                <th className="px-3 py-3">Courts</th>
                <th className="px-3 py-3">Indoor / outdoor</th>
                <th className="px-3 py-3">Surface</th>
                <th className="px-3 py-3">Lights</th>
                <th className="px-3 py-3">Access</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((facility) => {
                const href = safeHttpUrl(facility.website);
                return (
                  <tr key={facility.id} className="border-t border-[var(--line)]">
                    <td className="px-3 py-3">
                      <p className="font-medium">{facility.name}</p>
                      <p className="text-xs text-[var(--muted)]">
                        {facility.facility_type ?? "—"}
                      </p>
                      {href ? (
                        <a
                          href={href}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-[var(--court)] underline"
                        >
                          Website
                        </a>
                      ) : null}
                    </td>
                    <td className="px-3 py-3">
                      <Badge color={facilityColor(facility.source)}>
                        {FACILITY_SOURCE_LABELS[facility.source as FacilitySource] ??
                          facility.source}
                      </Badge>
                    </td>
                    <td className="px-3 py-3">
                      {facility.city ?? "—"}, {facility.state_code ?? "—"}
                      <p className="text-xs text-[var(--muted)]">{facility.address ?? "—"}</p>
                    </td>
                    <td className="px-3 py-3">{formatNumber(facility.court_count)}</td>
                    <td className="px-3 py-3">
                      {formatNumber(facility.indoor_courts)} / {formatNumber(facility.outdoor_courts)}
                    </td>
                    <td className="px-3 py-3">
                      {facility.surface_types?.join(", ") || "—"}
                    </td>
                    <td className="px-3 py-3">
                      {facility.has_lights == null ? "—" : facility.has_lights ? "Yes" : "No"}
                    </td>
                    <td className="px-3 py-3">
                      {facility.is_public == null
                        ? "—"
                        : facility.is_public
                          ? "Public"
                          : "Private"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <TablePager
            page={currentPage}
            total={filtered.length}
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
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30">
      <div className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">New facility</h2>
          <Button type="button" variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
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
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save facility"}
          </Button>
        </form>
      </div>
    </div>
  );
}
