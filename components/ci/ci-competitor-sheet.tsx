"use client";

import { useMemo, useState, useTransition } from "react";
import { SortableTh } from "@/components/sortable-th";
import { Badge, Button, Field, Input, MissingValue, Select, Sheet, Table, Td, THead } from "@/components/ui";
import { sortRows, type SortValue } from "@/lib/table-sort";
import { useTableSort } from "@/lib/use-table-sort";
import { createMembership, createPricingOffer, linkFacility, upsertCompetitor } from "@/lib/ci/actions";
import { activeScoreConfig } from "@/lib/ci/analyze";
import { formatScore } from "@/lib/ci/format";
import { scoreFacilityOperator } from "@/lib/ci/scoring/from-records";
import type { CiCompetitor, CiSnapshot } from "@/lib/ci/types";
import { formatNumber, formatUsdPrecise, safeHttpUrl } from "@/lib/format";

export function CiCompetitorSheet({
  competitor,
  snapshot,
  onClose,
}: {
  competitor: CiCompetitor;
  snapshot: CiSnapshot;
  onClose: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const links = snapshot.operatorFacilities.filter((item) => item.competitor_id === competitor.id);
  const facilities = links
    .map((link) => snapshot.facilities.find((facility) => facility.id === link.facility_id))
    .filter((item): item is NonNullable<typeof item> => item != null);
  const { sortKey, direction, toggleSort } = useTableSort<
    "name" | "city" | "courts" | "geocode"
  >();
  const sortedFacilities = useMemo(() => {
    if (!sortKey) return facilities;
    return sortRows(facilities, (facility) => {
      const values: Record<string, SortValue> = {
        name: facility.name,
        city: facility.postal_city,
        courts: facility.total_courts,
        geocode: facility.geocode_status,
      };
      return values[sortKey] ?? null;
    }, direction);
  }, [direction, facilities, sortKey]);
  const programs = snapshot.programs.filter((item) => item.competitor_id === competitor.id);
  const offers = snapshot.offers.filter((item) => item.competitor_id === competitor.id);
  const memberships = snapshot.memberships.filter((item) => item.competitor_id === competitor.id);
  const claims = snapshot.claims.filter(
    (item) =>
      (item.entity_type === "competitor" && item.entity_id === competitor.id) ||
      facilities.some((facility) => item.entity_type === "facility" && item.entity_id === facility.id),
  );
  const aliases = snapshot.aliases.filter((item) => item.competitor_id === competitor.id);
  const parent = snapshot.competitors.find((item) => item.id === competitor.parent_competitor_id);
  const config = activeScoreConfig(snapshot);
  const scored = (facilities.length > 0 ? facilities : [null]).map((facility) =>
    scoreFacilityOperator({
      competitor,
      facility,
      programs: snapshot.programs,
      offers: snapshot.offers,
      memberships: snapshot.memberships,
      schedules: snapshot.schedules,
      asOfDate: new Date().toISOString().slice(0, 10),
      config,
    }),
  );
  const website = safeHttpUrl(competitor.website);

  return (
    <Sheet title={competitor.name} onClose={onClose}>
      <div className="space-y-5">
        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Operating company and brand</h3>
          <p className="text-sm">Kind: {competitor.entity_kind}</p>
          <p className="text-sm">Legal name: {competitor.legal_name ?? <MissingValue />}</p>
          <p className="text-sm">Parent: {parent?.name ?? <MissingValue />}</p>
          <p className="text-sm">Aliases: {aliases.map((item) => item.alias_name).join(", ") || "—"}</p>
          {website ? (
            <a href={website} className="text-sm text-link" target="_blank" rel="noreferrer">
              Website
            </a>
          ) : null}
        </section>

        <section className="space-y-2">
          <h3 className="text-sm font-semibold">CSS and DCS</h3>
          {scored.map((score, index) => (
            <div key={facilities[index]?.id ?? "brand"} className="rounded-[var(--radius-card)] border border-border p-3">
              <p className="text-sm font-medium">{facilities[index]?.name ?? "Brand-level score"}</p>
              <p className="text-sm">CSS: {formatScore(score.css.css, score.css.cssMin, score.css.cssMax)}</p>
              <p className="text-sm">DCS: {formatNumber(score.dcs.dcs, 1)} {score.dcs.provisional ? "(Provisional)" : ""}</p>
              <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                {score.css.dimensions.map((dimension) => (
                  <li key={dimension.key}>
                    {dimension.label}: {formatScore(dimension.score, dimension.min, dimension.max)} — {dimension.explanation}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section>
          <h3 className="mb-2 text-sm font-semibold">Physical facilities</h3>
          <Table>
            <THead>
              <tr className="border-b border-border">
                <SortableTh label="Facility" column="name" sortKey={sortKey} direction={direction} onSort={toggleSort} />
                <SortableTh label="City" column="city" sortKey={sortKey} direction={direction} onSort={toggleSort} />
                <SortableTh label="Courts" column="courts" sortKey={sortKey} direction={direction} onSort={toggleSort} numeric />
                <SortableTh label="Geocode" column="geocode" sortKey={sortKey} direction={direction} onSort={toggleSort} />
              </tr>
            </THead>
            <tbody>
              {sortedFacilities.map((facility) => (
                <tr key={facility.id} className="border-b border-border last:border-b-0">
                  <Td>{facility.name}</Td>
                  <Td>{facility.postal_city ?? "—"}</Td>
                  <Td numeric>{facility.total_courts == null ? <MissingValue /> : formatNumber(facility.total_courts)}</Td>
                  <Td>{facility.geocode_status}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </section>

        <section>
          <h3 className="mb-2 text-sm font-semibold">Programs</h3>
          <ul className="space-y-1 text-sm">
            {programs.map((program) => (
              <li key={program.id}>
                {program.name} · {program.evidence_status}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3 className="mb-2 text-sm font-semibold">Pricing offers</h3>
          <ul className="space-y-1 text-sm">
            {offers.map((offer) => (
              <li key={offer.id}>
                {offer.offer_name}: {offer.regular_price == null ? "—" : formatUsdPrecise(offer.regular_price)} · {offer.evidence_status}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3 className="mb-2 text-sm font-semibold">Memberships</h3>
          <ul className="space-y-1 text-sm">
            {memberships.map((item) => (
              <li key={item.id}>
                {item.plan_name}: {item.monthly_fee == null ? "—" : formatUsdPrecise(item.monthly_fee)} / mo
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3 className="mb-2 text-sm font-semibold">Sources and evidence</h3>
          <ul className="space-y-1 text-sm">
            {claims.map((claim) => (
              <li key={claim.id}>
                {claim.claim_field ?? "claim"} · {claim.evidence_status} · {claim.claim_value ?? "—"}
              </li>
            ))}
          </ul>
        </section>

        <form
          className="space-y-3 border-t border-border pt-4"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            startTransition(async () => {
              const result = await upsertCompetitor({
                id: competitor.id,
                name: String(form.get("name") ?? competitor.name),
                legalName: String(form.get("legal_name") ?? ""),
                category: String(form.get("category") ?? ""),
                website: String(form.get("website") ?? ""),
                notes: String(form.get("notes") ?? ""),
                status: String(form.get("status") ?? competitor.status),
              });
              setMessage(result.error ?? "Competitor updated.");
            });
          }}
        >
          <h3 className="text-sm font-semibold">Edit competitor</h3>
          <Field label="Name"><Input name="name" defaultValue={competitor.name} /></Field>
          <Field label="Legal name"><Input name="legal_name" defaultValue={competitor.legal_name ?? ""} /></Field>
          <Field label="Category"><Input name="category" defaultValue={competitor.category ?? ""} /></Field>
          <Field label="Website"><Input name="website" defaultValue={competitor.website ?? ""} /></Field>
          <Field label="Status"><Input name="status" defaultValue={competitor.status} /></Field>
          <Field label="Notes"><Input name="notes" defaultValue={competitor.notes ?? ""} /></Field>
          <Button type="submit" disabled={pending}>Save competitor</Button>
        </form>

        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            startTransition(async () => {
              const result = await linkFacility({
                competitorId: competitor.id,
                facilityId: String(form.get("facility_id") ?? ""),
              });
              setMessage(result.error ?? "Facility linked.");
            });
          }}
        >
          <h3 className="text-sm font-semibold">Link a facility</h3>
          <Field label="Facility">
            <Select name="facility_id" required>
              {snapshot.facilities.map((facility) => (
                <option key={facility.id} value={facility.id}>{facility.name}</option>
              ))}
            </Select>
          </Field>
          <Button type="submit" variant="secondary" disabled={pending}>Link facility</Button>
        </form>

        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            startTransition(async () => {
              const price = String(form.get("regular_price") ?? "");
              const result = await createPricingOffer({
                competitorId: competitor.id,
                facilityId: String(form.get("facility_id") ?? "") || undefined,
                offerName: String(form.get("offer_name") ?? ""),
                lessonType: String(form.get("lesson_type") ?? ""),
                regularPrice: price === "" ? null : Number(price),
                audience: String(form.get("audience") ?? ""),
              });
              setMessage(result.error ?? "Pricing offer saved.");
            });
          }}
        >
          <h3 className="text-sm font-semibold">Log a pricing offer</h3>
          <Field label="Offer name"><Input name="offer_name" required /></Field>
          <Field label="Lesson type"><Input name="lesson_type" placeholder="group" /></Field>
          <Field label="Regular price (USD)"><Input name="regular_price" type="number" step="0.01" /></Field>
          <Field label="Audience"><Input name="audience" /></Field>
          <Field label="Facility">
            <Select name="facility_id">
              <option value="">Brand-level</option>
              {facilities.map((facility) => (
                <option key={facility.id} value={facility.id}>{facility.name}</option>
              ))}
            </Select>
          </Field>
          <Button type="submit" variant="secondary" disabled={pending}>Save offer</Button>
        </form>

        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            startTransition(async () => {
              const monthly = String(form.get("monthly_fee") ?? "");
              const result = await createMembership({
                competitorId: competitor.id,
                planName: String(form.get("plan_name") ?? ""),
                monthlyFee: monthly === "" ? null : Number(monthly),
              });
              setMessage(result.error ?? "Membership saved.");
            });
          }}
        >
          <h3 className="text-sm font-semibold">Log a membership</h3>
          <Field label="Plan name"><Input name="plan_name" required /></Field>
          <Field label="Monthly fee (USD)"><Input name="monthly_fee" type="number" step="0.01" /></Field>
          <Button type="submit" variant="secondary" disabled={pending}>Save membership</Button>
        </form>
        {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
        <Badge tone="info">Unknown numeric fields stay blank rather than zero.</Badge>
      </div>
    </Sheet>
  );
}
