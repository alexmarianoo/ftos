"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import {
  createManualListing,
  updateListingNotes,
  updateListingStatus,
} from "@/app/actions";
import {
  Badge,
  Button,
  EmptyState,
  Field,
  Input,
  MissingValue,
  Select,
  Sheet,
  Table,
  Td,
  Textarea,
  THead,
  type BadgeTone,
} from "@/components/ui";
import {
  DEAL_TYPE_LABELS,
  DEAL_TYPES,
  LISTING_STATUS_LABELS,
  LISTING_STATUSES,
  US_STATES,
} from "@/lib/constants";
import {
  formatAcres,
  formatDateTime,
  formatSqft,
  formatUsd,
  formatUsdMonthly,
  safeHttpUrl,
  toNumber,
} from "@/lib/format";
import { CiLandAnalysisPanel } from "@/components/ci/ci-land-analysis-panel";
import { ExportCsvButton } from "@/components/export-csv-button";
import {
  loadCountyByCityId,
  loadListingsForExport,
} from "@/lib/client-queries";
import { csvFilename, downloadCsv, toCsv } from "@/lib/csv-export";
import { SortableTh } from "@/components/sortable-th";
import { sortRows, type SortValue } from "@/lib/table-sort";
import { useTableSort } from "@/lib/use-table-sort";
import type { DealType, ListingStatus, ListingTableRow } from "@/lib/types";

type ListingSortKey =
  | "listing"
  | "location"
  | "area"
  | "price"
  | "status"
  | "notes"
  | "seen";

function listingSortValue(row: ListingTableRow, key: ListingSortKey): SortValue {
  switch (key) {
    case "listing":
      return row.title;
    case "location":
      return `${row.city}, ${row.state_code}`;
    case "area":
      return row.acres ?? row.sqft;
    case "price":
      return row.monthly_price_usd ?? row.sale_price_usd;
    case "status":
      return row.status;
    case "notes":
      return row.notes;
    case "seen":
      return row.last_seen_at ? Date.parse(row.last_seen_at) : null;
  }
}

const STATUS_TONES: Record<ListingStatus, BadgeTone> = {
  active: "success",
  under_review: "warning",
  shortlisted: "info",
  rejected: "error",
  archived: "neutral",
};

export function ListingsTable({ listings }: { listings: ListingTableRow[] }) {
  const [query, setQuery] = useState("");
  const [state, setState] = useState("");
  const [status, setStatus] = useState("");
  const [dealType, setDealType] = useState("");
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<ListingTableRow | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { sortKey, direction, toggleSort } = useTableSort<ListingSortKey>(
    "seen",
    "desc",
  );

  const filtered = useMemo(() => {
    return listings.filter((item) => {
      const haystack = `${item.title} ${item.city} ${item.address ?? ""} ${item.source}`.toLowerCase();
      if (query && !haystack.includes(query.toLowerCase())) return false;
      if (state && item.state_code !== state) return false;
      if (status && item.status !== status) return false;
      if (dealType && item.deal_type !== dealType) return false;
      return true;
    });
  }, [listings, query, state, status, dealType]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    return sortRows(filtered, (row) => listingSortValue(row, sortKey), direction);
  }, [filtered, sortKey, direction]);

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <ExportCsvButton
          onExport={async () => {
            const [rows, counties] = await Promise.all([
              loadListingsForExport(),
              loadCountyByCityId(),
            ]);
            const matching = rows.filter((item) => {
              const haystack = `${item.title} ${item.city} ${item.address ?? ""} ${item.source}`.toLowerCase();
              if (query && !haystack.includes(query.toLowerCase())) return false;
              if (state && item.state_code !== state) return false;
              if (status && item.status !== status) return false;
              if (dealType && item.deal_type !== dealType) return false;
              return true;
            });
            const ordered = sortKey
              ? sortRows(matching, (row) => listingSortValue(row, sortKey), direction)
              : matching;
            downloadCsv(
              csvFilename("land-listings"),
              toCsv(
                [
                  "ID",
                  "Listing",
                  "Source",
                  "City",
                  "State",
                  "County",
                  "Address",
                  "Acres",
                  "Sq ft",
                  "Monthly price USD",
                  "Sale price USD",
                  "Status",
                  "Notes",
                  "Seen",
                ],
                ordered.map((row) => [
                  row.id,
                  row.title,
                  row.source,
                  row.city,
                  row.state_code,
                  row.city_id ? counties[row.city_id] ?? null : null,
                  row.address,
                  row.acres,
                  row.sqft,
                  row.monthly_price_usd,
                  row.sale_price_usd,
                  row.status,
                  row.notes,
                  row.last_seen_at,
                ]),
              ),
            );
          }}
        />
      </div>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="min-w-[12rem] flex-1">
            <Field label="Search">
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Title, city, source…"
              />
            </Field>
          </div>
          <div className="w-full sm:w-28">
            <Field label="State">
              <Select value={state} onChange={(event) => setState(event.target.value)}>
                <option value="">All</option>
                {US_STATES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.code}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="w-full sm:w-44">
          <Field label="Status">
            <Select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All</option>
              {LISTING_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {LISTING_STATUS_LABELS[item]}
                </option>
              ))}
            </Select>
          </Field>
          </div>
          <div className="w-full sm:w-44">
          <Field label="Type">
            <Select value={dealType} onChange={(event) => setDealType(event.target.value)}>
              <option value="">All</option>
              {DEAL_TYPES.map((item) => (
                <option key={item} value={item}>
                  {DEAL_TYPE_LABELS[item]}
                </option>
              ))}
            </Select>
          </Field>
          </div>
        </div>
        <Button type="button" className="lg:mb-0" onClick={() => setOpen(true)}>
          Add Land Listing
        </Button>
      </div>

      {message ? (
        <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
          {message}
        </p>
      ) : null}

      {listings.length === 0 ? (
        <EmptyState
          title="No land listings yet"
          description="The land_listings table is empty. Listings arrive from this dashboard or from search agents."
          hint="Grok Bot agents and ingest scripts should call POST /api/ingest/listings with Authorization: Bearer INGEST_API_KEY. You can also add a listing manually on this screen."
        />
      ) : (
        <Table>
          <THead>
            <tr className="border-b border-border">
              <SortableTh label="Listing" column="listing" sortKey={sortKey} direction={direction} onSort={toggleSort} />
              <SortableTh label="Location" column="location" sortKey={sortKey} direction={direction} onSort={toggleSort} />
              <SortableTh label="Area" column="area" sortKey={sortKey} direction={direction} onSort={toggleSort} numeric />
              <SortableTh label="Price" column="price" sortKey={sortKey} direction={direction} onSort={toggleSort} numeric />
              <SortableTh label="Status" column="status" sortKey={sortKey} direction={direction} onSort={toggleSort} />
              <SortableTh label="Notes" column="notes" sortKey={sortKey} direction={direction} onSort={toggleSort} />
              <SortableTh label="Seen" column="seen" sortKey={sortKey} direction={direction} onSort={toggleSort} />
            </tr>
          </THead>
          <tbody>
            {sorted.map((listing) => (
              <ListingRow
                key={listing.id}
                listing={listing}
                pending={pending}
                onStatus={(next) => {
                  startTransition(async () => {
                    const result = await updateListingStatus(listing.id, next);
                    setMessage(result.error);
                  });
                }}
                onNotes={(notes) => {
                  startTransition(async () => {
                    const result = await updateListingNotes(listing.id, notes);
                    setMessage(result.error);
                  });
                }}
                onOpen={() => setDetail(listing)}
              />
            ))}
          </tbody>
        </Table>
      )}

      {open ? (
        <ManualListingSheet
          onClose={() => setOpen(false)}
          onSaved={(error) => {
            setMessage(error);
            if (!error) setOpen(false);
          }}
        />
      ) : null}
      {detail ? (
        <Sheet title={detail.title} onClose={() => setDetail(null)}>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {detail.city}, {detail.state_code}
            </p>
            <CiLandAnalysisPanel listing={detail} />
          </div>
        </Sheet>
      ) : null}
    </div>
  );
}

function ListingRow({
  listing,
  pending,
  onStatus,
  onNotes,
  onOpen,
}: {
  listing: ListingTableRow;
  pending: boolean;
  onStatus: (status: ListingStatus) => void;
  onNotes: (notes: string) => void;
  onOpen: () => void;
}) {
  const [notes, setNotes] = useState(listing.notes ?? "");
  const href = safeHttpUrl(listing.source_url);
  const status = listing.status as ListingStatus;

  return (
    <tr className="border-b border-border last:border-b-0 hover:bg-accent/40">
      <Td>
        <button type="button" className="text-left font-medium text-link" onClick={onOpen}>
          {listing.title}
        </button>
        <p className="mt-1 text-xs leading-4 text-muted-foreground">
          {listing.source} · {DEAL_TYPE_LABELS[listing.deal_type as DealType] ?? listing.deal_type}
        </p>
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-block text-xs text-link hover:underline"
          >
            Open listing
          </a>
        ) : null}
      </Td>
      <Td>
        <p>
          {listing.city}, {listing.state_code}
        </p>
        <p className="mt-1 text-xs leading-4 text-muted-foreground">
          {listing.address ? listing.address : <MissingValue />}
        </p>
      </Td>
      <Td numeric>
        {listing.acres == null ? <MissingValue /> : formatAcres(listing.acres)}
        <p className="mt-1 text-xs leading-4 text-muted-foreground">
          {listing.sqft == null ? <MissingValue /> : formatSqft(listing.sqft)}
        </p>
      </Td>
      <Td numeric>
        {listing.monthly_price_usd == null ? (
          <MissingValue />
        ) : (
          formatUsdMonthly(listing.monthly_price_usd)
        )}
        <p className="mt-1 text-xs leading-4 text-muted-foreground">
          {listing.sale_price_usd == null ? <MissingValue /> : formatUsd(listing.sale_price_usd)}
        </p>
      </Td>
      <Td>
        <div className="mb-2">
          <Badge tone={STATUS_TONES[status] ?? "neutral"}>
            {LISTING_STATUS_LABELS[status] ?? listing.status}
          </Badge>
        </div>
        <Select
          aria-label={`Status for ${listing.title}`}
          value={listing.status}
          disabled={pending}
          onChange={(event) => onStatus(event.target.value as ListingStatus)}
        >
          {LISTING_STATUSES.map((item) => (
            <option key={item} value={item}>
              {LISTING_STATUS_LABELS[item]}
            </option>
          ))}
        </Select>
      </Td>
      <Td>
        <Textarea
          rows={3}
          aria-label={`Notes for ${listing.title}`}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
        <Button
          type="button"
          variant="secondary"
          className="mt-2"
          disabled={pending}
          onClick={() => onNotes(notes)}
        >
          Save notes
        </Button>
      </Td>
      <Td>
        <span className="text-xs leading-4 text-muted-foreground">
          {listing.last_seen_at ? formatDateTime(listing.last_seen_at) : <MissingValue />}
        </span>
      </Td>
    </tr>
  );
}

function ManualListingSheet({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: (error: string | null) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <Sheet title="Add Land Listing" onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          startTransition(async () => {
            const result = await createManualListing({
              title: String(form.get("title") ?? ""),
              source_url: String(form.get("source_url") ?? ""),
              deal_type: String(form.get("deal_type") ?? "ground_lease") as DealType,
              status: String(form.get("status") ?? "active") as ListingStatus,
              address: String(form.get("address") ?? ""),
              city: String(form.get("city") ?? ""),
              state_code: String(form.get("state_code") ?? ""),
              zip_code: String(form.get("zip_code") ?? ""),
              acres: toNumber(String(form.get("acres") ?? "")),
              sqft: toNumber(String(form.get("sqft") ?? "")),
              monthly_price_usd: toNumber(String(form.get("monthly_price_usd") ?? "")),
              sale_price_usd: toNumber(String(form.get("sale_price_usd") ?? "")),
              zoning: String(form.get("zoning") ?? ""),
              fits_courts_estimate: toNumber(String(form.get("fits_courts_estimate") ?? "")),
              notes: String(form.get("notes") ?? ""),
              latitude: toNumber(String(form.get("latitude") ?? "")),
              longitude: toNumber(String(form.get("longitude") ?? "")),
            });
            setError(result.error);
            onSaved(result.error);
          });
        }}
      >
        <Field label="Title">
          <Input name="title" required />
        </Field>
        <Field label="Source URL (optional)">
          <Input name="source_url" placeholder="https://…" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Type">
            <Select name="deal_type" defaultValue="ground_lease">
              {DEAL_TYPES.map((item) => (
                <option key={item} value={item}>
                  {DEAL_TYPE_LABELS[item]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Status">
            <Select name="status" defaultValue="active">
              {LISTING_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {LISTING_STATUS_LABELS[item]}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Address">
          <Input name="address" />
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="City">
            <Input name="city" required />
          </Field>
          <Field label="State">
            <Select name="state_code" defaultValue="TX" required>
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
        <div className="grid grid-cols-2 gap-3">
          <Field label="Acres">
            <Input name="acres" type="number" step="0.001" />
          </Field>
          <Field label="Sq ft">
            <Input name="sqft" type="number" />
          </Field>
          <Field label="Monthly price (USD)">
            <Input name="monthly_price_usd" type="number" step="0.01" />
          </Field>
          <Field label="Sale price (USD)">
            <Input name="sale_price_usd" type="number" step="0.01" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Zoning">
            <Input name="zoning" />
          </Field>
          <Field label="Estimated courts">
            <Input name="fits_courts_estimate" type="number" />
          </Field>
          <Field label="Latitude">
            <Input name="latitude" type="number" step="any" />
          </Field>
          <Field label="Longitude">
            <Input name="longitude" type="number" step="any" />
          </Field>
        </div>
        <Field label="Notes">
          <Textarea name="notes" rows={3} />
        </Field>
        {error ? (
          <p className="text-sm text-error-fg" role="alert">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save listing"}
        </Button>
      </form>
    </Sheet>
  );
}
