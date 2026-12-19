"use client";

import { useMemo, useState, useTransition } from "react";
import {
  createManualListing,
  updateListingNotes,
  updateListingStatus,
} from "@/app/actions";
import { Badge, Button, EmptyState, Field, Input, Select, Textarea } from "@/components/ui";
import {
  DEAL_TYPE_LABELS,
  DEAL_TYPES,
  LISTING_STATUS_COLORS,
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
import type { DealType, LandListing, ListingStatus } from "@/lib/types";

export function ListingsTable({ listings }: { listings: LandListing[] }) {
  const [query, setQuery] = useState("");
  const [state, setState] = useState("");
  const [status, setStatus] = useState("");
  const [dealType, setDealType] = useState("");
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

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

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-2xl border border-[var(--line)] bg-white p-4 md:grid-cols-5">
        <Field label="Search">
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Title, city, source…"
          />
        </Field>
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
        <div className="flex items-end">
          <Button type="button" onClick={() => setOpen(true)}>
            Add listing
          </Button>
        </div>
      </div>

      {message ? (
        <p className="rounded-lg bg-[var(--panel)] px-3 py-2 text-sm">{message}</p>
      ) : null}

      {listings.length === 0 ? (
        <EmptyState
          title="No land listings yet"
          description="The land_listings table is empty. Listings arrive from this dashboard or from search agents."
          hint="Grok Bot agents and ingest scripts should call POST /api/ingest/listings with Authorization: Bearer INGEST_API_KEY. You can also add a listing manually on this screen."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[var(--panel)] text-xs uppercase tracking-wide text-[var(--muted)]">
              <tr>
                <th className="px-3 py-3">Listing</th>
                <th className="px-3 py-3">Location</th>
                <th className="px-3 py-3">Area</th>
                <th className="px-3 py-3">Price</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Notes</th>
                <th className="px-3 py-3">Last seen</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((listing) => (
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
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {open ? (
        <ManualListingDrawer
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

function ListingRow({
  listing,
  pending,
  onStatus,
  onNotes,
}: {
  listing: LandListing;
  pending: boolean;
  onStatus: (status: ListingStatus) => void;
  onNotes: (notes: string) => void;
}) {
  const [notes, setNotes] = useState(listing.notes ?? "");
  const href = safeHttpUrl(listing.source_url);

  return (
    <tr className="border-t border-[var(--line)] align-top">
      <td className="px-3 py-3">
        <p className="font-medium text-[var(--ink)]">{listing.title}</p>
        <p className="text-xs text-[var(--muted)]">
          {listing.source} · {DEAL_TYPE_LABELS[listing.deal_type as DealType] ?? listing.deal_type}
        </p>
        {href ? (
          <a href={href} target="_blank" rel="noreferrer" className="text-xs text-[var(--court)] underline">
            Open listing
          </a>
        ) : null}
      </td>
      <td className="px-3 py-3">
        {listing.city}, {listing.state_code}
        <p className="text-xs text-[var(--muted)]">{listing.address ?? "—"}</p>
      </td>
      <td className="px-3 py-3">
        {formatAcres(listing.acres)}
        <p className="text-xs text-[var(--muted)]">{formatSqft(listing.sqft)}</p>
      </td>
      <td className="px-3 py-3">
        {formatUsdMonthly(listing.monthly_price_usd)}
        <p className="text-xs text-[var(--muted)]">{formatUsd(listing.sale_price_usd)}</p>
      </td>
      <td className="px-3 py-3">
        <div className="mb-2">
          <Badge color={LISTING_STATUS_COLORS[listing.status as ListingStatus]}>
            {LISTING_STATUS_LABELS[listing.status as ListingStatus] ?? listing.status}
          </Badge>
        </div>
        <Select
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
      </td>
      <td className="px-3 py-3">
        <Textarea
          rows={3}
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
      </td>
      <td className="px-3 py-3 text-xs text-[var(--muted)]">
        {formatDateTime(listing.last_seen_at)}
      </td>
    </tr>
  );
}

function ManualListingDrawer({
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
          <h2 className="text-lg font-semibold">New listing</h2>
          <Button type="button" variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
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
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save listing"}
          </Button>
        </form>
      </div>
    </div>
  );
}
