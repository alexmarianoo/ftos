import { accessibleCourtEquivalents } from "@/lib/ci/scoring/capacity";
import { parseScoreModelConfig } from "@/lib/ci/scoring/config";
import { facilityAceInput, scoreFacilityOperator } from "@/lib/ci/scoring/from-records";
import { haversineMiles } from "@/lib/ci/scoring/geo";
import { todayIsoDate } from "@/lib/ci/format";
import type { CiSnapshot } from "@/lib/ci/types";
import type { ListingTableRow } from "@/lib/types";

export function activeScoreConfig(snapshot: CiSnapshot) {
  const active =
    snapshot.scoreModels.find((model) => model.is_active) ??
    snapshot.scoreModels[0] ??
    null;
  return parseScoreModelConfig(active?.config ?? null);
}

export function scoreSnapshotCompetitors(snapshot: CiSnapshot) {
  const config = activeScoreConfig(snapshot);
  const asOfDate = todayIsoDate();
  return snapshot.competitors.map((competitor) => {
    const links = snapshot.operatorFacilities.filter(
      (link) => link.competitor_id === competitor.id,
    );
    const facilities = links
      .map((link) => snapshot.facilities.find((facility) => facility.id === link.facility_id))
      .filter((facility): facility is NonNullable<typeof facility> => facility != null);
    const scoredFacilities = (facilities.length > 0 ? facilities : [null]).map(
      (facility) => ({
        facility,
        score: scoreFacilityOperator({
          competitor,
          facility,
          programs: snapshot.programs,
          offers: snapshot.offers,
          memberships: snapshot.memberships,
          schedules: snapshot.schedules,
          asOfDate,
          config,
        }),
      }),
    );
    return { competitor, facilities, scoredFacilities };
  });
}

export function mapFacilities(snapshot: CiSnapshot) {
  const config = activeScoreConfig(snapshot);
  const asOfDate = todayIsoDate();
  return snapshot.facilities.map((facility) => {
    const links = snapshot.operatorFacilities.filter(
      (link) => link.facility_id === facility.id,
    );
    const operators = links
      .map((link) =>
        snapshot.competitors.find((competitor) => competitor.id === link.competitor_id),
      )
      .filter((item): item is NonNullable<typeof item> => item != null);
    const offers = snapshot.offers.filter((offer) => offer.facility_id === facility.id);
    const prices = offers
      .map((offer) => offer.regular_price)
      .filter((value): value is number => value != null);
    const primary = operators[0] ?? null;
    const score = primary
      ? scoreFacilityOperator({
          competitor: primary,
          facility,
          programs: snapshot.programs,
          offers: snapshot.offers,
          memberships: snapshot.memberships,
          schedules: snapshot.schedules,
          asOfDate,
          config,
        })
      : null;
    return {
      facility,
      operators,
      offers,
      priceMin: prices.length ? Math.min(...prices) : null,
      priceMax: prices.length ? Math.max(...prices) : null,
      score,
      mapped:
        facility.geocode_status !== "pending" &&
        facility.latitude != null &&
        facility.longitude != null,
    };
  });
}

export function analyzeListing(
  listing: ListingTableRow,
  snapshot: CiSnapshot,
  radiusMiles: number,
) {
  const config = activeScoreConfig(snapshot);
  const asOfDate = todayIsoDate();
  const facilities = mapFacilities(snapshot);
  const nearby = facilities
    .filter((item) => item.mapped)
    .map((item) => {
      const distance =
        listing.latitude != null && listing.longitude != null
          ? haversineMiles(
              listing.latitude,
              listing.longitude,
              item.facility.latitude as number,
              item.facility.longitude as number,
            )
          : null;
      const primary = item.operators[0] ?? null;
      const score =
        primary && listing.latitude != null && listing.longitude != null
          ? scoreFacilityOperator({
              competitor: primary,
              facility: item.facility,
              programs: snapshot.programs,
              offers: snapshot.offers,
              memberships: snapshot.memberships,
              schedules: snapshot.schedules,
              asOfDate,
              config,
              anchor: { latitude: listing.latitude, longitude: listing.longitude },
            })
          : item.score;
      return { ...item, distance, score };
    })
    .filter((item) => item.distance != null && item.distance <= radiusMiles)
    .sort((a, b) => (b.score?.cts.ctsMax ?? -1) - (a.score?.cts.ctsMax ?? -1));

  const ace = accessibleCourtEquivalents(
    nearby.map((item) =>
      facilityAceInput(
        item.facility,
        snapshot.programs.some((program) => program.facility_id === item.facility.id)
          ? true
          : null,
      ),
    ),
    config,
  );

  const competitorIds = new Set(
    nearby.flatMap((item) => item.operators.map((operator) => operator.id)),
  );
  const reviews = snapshot.reviewTasks.filter(
    (task) =>
      task.status === "open" &&
      ((task.entity_type === "facility" &&
        nearby.some((item) => item.facility.id === task.entity_id)) ||
        (task.entity_type === "competitor" &&
          task.entity_id != null &&
          competitorIds.has(task.entity_id))),
  );

  return { nearby, ace, reviews, config, unmapped: facilities.filter((item) => !item.mapped) };
}
