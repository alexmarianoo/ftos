import type {
  FastTennisAssumptions,
  NormalizedPrice,
  PriceOfferInput,
} from "@/lib/ci/scoring/types";

const WEEKS_PER_MONTH = 52 / 12;

export function isOfferCurrent(
  offer: PriceOfferInput,
  asOfDate: string,
): boolean {
  if (offer.evidenceStatus === "historical" || offer.evidenceStatus === "conflicting") {
    return false;
  }
  if (offer.validFrom && offer.validFrom > asOfDate) return false;
  if (offer.validTo && offer.validTo < asOfDate) return false;
  return true;
}

export function isRegularComparableOffer(
  offer: PriceOfferInput,
  asOfDate: string,
): boolean {
  if (!isOfferCurrent(offer, asOfDate)) return false;
  if (offer.isPromo || offer.isFreeTrial) return false;
  if (offer.evidenceStatus === "inferred") return false;
  return offer.isComparableM1 || offer.isComparableM2;
}

export function pricePerLesson(offer: PriceOfferInput): number | null {
  if (offer.regularPrice == null) return null;
  if (offer.regularPrice === 0 && !offer.isFreeTrial) return null;
  if (offer.priceIsGroupTotal) {
    if (offer.groupSize == null || offer.groupSize <= 0) return null;
    return offer.regularPrice / offer.groupSize;
  }
  if (offer.lessonsPerPackage == null) {
    if (offer.advertisedMonthlyPrice != null && offer.sessionsPerWeek != null) {
      return null;
    }
    return offer.regularPrice;
  }
  if (offer.lessonsPerPackage <= 0) return null;
  return offer.regularPrice / offer.lessonsPerPackage;
}

export function pricePerHour(offer: PriceOfferInput): number | null {
  const perLesson = pricePerLesson(offer);
  if (perLesson == null) return null;
  if (offer.durationMinutes == null || offer.durationMinutes <= 0) return null;
  return perLesson * (60 / offer.durationMinutes);
}

export function monthlyEquivalent(
  offer: PriceOfferInput,
  frequency: number | null = offer.sessionsPerWeek,
): number | null {
  if (offer.advertisedMonthlyPrice != null && offer.advertisedMonthlyPrice > 0) {
    if (frequency == null || offer.sessionsPerWeek == null) {
      return offer.advertisedMonthlyPrice;
    }
    if (frequency === offer.sessionsPerWeek) return offer.advertisedMonthlyPrice;
  }
  const perLesson = pricePerLesson(offer);
  if (perLesson == null || frequency == null || frequency <= 0) return null;
  return perLesson * frequency * WEEKS_PER_MONTH;
}

export function impliedPricePerLessonFromMonthly(
  monthly: number,
  frequency: number,
): number | null {
  if (monthly <= 0 || frequency <= 0) return null;
  return monthly / (frequency * WEEKS_PER_MONTH);
}

export function firstYearMonthlyCost(input: {
  monthlyLessons: number | null;
  requiredMonthlyMembership: number | null;
  requiredInitiation: number | null;
  otherRequiredAnnualFees: number | null;
}): number | null {
  if (input.monthlyLessons == null) return null;
  const membership = input.requiredMonthlyMembership ?? 0;
  const initiation = (input.requiredInitiation ?? 0) / 12;
  const other = (input.otherRequiredAnnualFees ?? 0) / 12;
  return input.monthlyLessons + membership + initiation + other;
}

export function normalizeOffer(
  offer: PriceOfferInput,
  asOfDate: string,
): NormalizedPrice {
  if (!isOfferCurrent(offer, asOfDate)) {
    return {
      offerId: offer.id,
      comparable: false,
      reason: "Offer is expired, not yet valid, historical, or conflicting.",
      pricePerLesson: null,
      pricePerHour: null,
      monthlyEquivalent: null,
      advertisedMonthly: offer.advertisedMonthlyPrice,
    };
  }
  if (offer.isPromo || offer.isFreeTrial) {
    return {
      offerId: offer.id,
      comparable: false,
      reason: "Promotional or free-trial offers are excluded from regular comparable pricing.",
      pricePerLesson: null,
      pricePerHour: null,
      monthlyEquivalent: null,
      advertisedMonthly: offer.advertisedMonthlyPrice,
    };
  }
  if (offer.priceIsGroupTotal && (offer.groupSize == null || offer.groupSize <= 0)) {
    return {
      offerId: offer.id,
      comparable: false,
      reason: "Group size is unknown, so the group total is not comparable per student.",
      pricePerLesson: null,
      pricePerHour: null,
      monthlyEquivalent: null,
      advertisedMonthly: offer.advertisedMonthlyPrice,
    };
  }

  const perLesson = pricePerLesson(offer);
  const perHour = pricePerHour(offer);
  const monthly = monthlyEquivalent(offer);
  const comparable =
    isRegularComparableOffer(offer, asOfDate) && monthly != null;

  return {
    offerId: offer.id,
    comparable,
    reason: comparable
      ? null
      : "Offer is missing a comparable monthly equivalent or is not marked comparable to Fast Tennis M1/M2.",
    pricePerLesson: perLesson,
    pricePerHour: perHour,
    monthlyEquivalent: monthly,
    advertisedMonthly: offer.advertisedMonthlyPrice,
  };
}

export function costRatio(
  competitorMonthly: number | null,
  fastTennisMonthly: number,
): number | null {
  if (competitorMonthly == null || fastTennisMonthly <= 0) return null;
  return competitorMonthly / fastTennisMonthly;
}

export function priceScoreFromRatio(ratio: number | null): number | null {
  if (ratio == null || !Number.isFinite(ratio) || ratio < 0) return null;
  if (ratio <= 0.7) return 5;
  if (ratio <= 0.9) return 4;
  if (ratio <= 1.1) return 3;
  if (ratio <= 1.3) return 2;
  if (ratio <= 1.6) return 1;
  return 0;
}

export function selectLowestRegularOffer(
  offers: PriceOfferInput[],
  asOfDate: string,
  frequency: "m1" | "m2",
): { offer: PriceOfferInput; monthly: number } | null {
  const eligible = offers
    .filter((offer) =>
      frequency === "m1" ? offer.isComparableM1 : offer.isComparableM2,
    )
    .filter((offer) => isRegularComparableOffer(offer, asOfDate))
    .map((offer) => ({
      offer,
      monthly: monthlyEquivalent(
        offer,
        frequency === "m1" ? 1 : (offer.sessionsPerWeek ?? 2),
      ),
    }))
    .filter(
      (item): item is { offer: PriceOfferInput; monthly: number } =>
        item.monthly != null,
    )
    .sort((a, b) => a.monthly - b.monthly);

  return eligible[0] ?? null;
}

export function weightedDescriptiveRatio(
  c1: number | null,
  c2: number | null,
  assumptions: FastTennisAssumptions,
): number | null {
  const r1 = costRatio(c1, assumptions.m1MonthlyUsd);
  const r2 = costRatio(c2, assumptions.m2MonthlyUsd);
  if (r1 == null && r2 == null) return null;
  if (r1 != null && r2 != null) {
    return assumptions.mixM1 * r1 + assumptions.mixM2 * r2;
  }
  return r1 ?? r2;
}
