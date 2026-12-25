import { classifyAceCategory } from "@/lib/ci/scoring/capacity";
import { DEFAULT_COMPETITIVE_CONFIG } from "@/lib/ci/scoring/config";
import { scoreCompetitorSnapshot } from "@/lib/ci/scoring/index";
import type {
  AccessConditions,
  AudienceCoverage,
  CompetitiveScoreConfig,
  DcsField,
  EvidenceStatus,
  PriceOfferInput,
} from "@/lib/ci/scoring/types";
import type {
  CiCompetitor,
  CiFacility,
  CiMembership,
  CiOperatorFacility,
  CiPricingOffer,
  CiProgram,
  CiProgramSchedule,
} from "@/lib/ci/types";

function asStatus(value: string | null | undefined): EvidenceStatus {
  if (
    value === "reported" ||
    value === "confirmed" ||
    value === "derived" ||
    value === "inferred" ||
    value === "historical" ||
    value === "conflicting"
  ) {
    return value;
  }
  return "unknown";
}

function toNumber(value: number | string | null | undefined): number | null {
  if (value == null || value === "") return null;
  const amount = typeof value === "number" ? value : Number(value);
  return Number.isFinite(amount) ? amount : null;
}

function mergeAudience(programs: CiProgram[]): AudienceCoverage {
  const merge = (
    key: keyof Pick<
      CiProgram,
      | "serves_adults"
      | "serves_youth"
      | "serves_beginners"
      | "serves_intermediate"
      | "serves_advanced"
    >,
  ): boolean | null => {
    if (programs.some((program) => program[key] === true)) return true;
    if (programs.length > 0 && programs.every((program) => program[key] === false)) {
      return false;
    }
    return null;
  };
  return {
    adults: merge("serves_adults"),
    youth: merge("serves_youth"),
    beginners: merge("serves_beginners"),
    intermediate: merge("serves_intermediate"),
    advanced: merge("serves_advanced"),
  };
}

function accessFromRecords(
  competitor: CiCompetitor,
  facility: CiFacility | null,
  memberships: CiMembership[],
): AccessConditions {
  const access = facility?.access_type ?? null;
  let openToTargetAudience: boolean | null = null;
  if (
    access === "public" ||
    access === "program_access" ||
    access === "community_reservation" ||
    access === "members_and_pay_to_play" ||
    access === "members_and_nonmembers"
  ) {
    openToTargetAudience = true;
  } else if (access === "residents_only" || access === "members_only") {
    openToTargetAudience = false;
  }

  const membershipRequired =
    competitor.member_required_for_lessons ??
    memberships.find((item) => item.required_for_lessons != null)
      ?.required_for_lessons ??
    null;

  const commitments = memberships
    .map((item) => item.commitment_months)
    .filter((value): value is number => value != null);
  const commitmentAtMostThreeMonths =
    commitments.length === 0
      ? membershipRequired === false
        ? true
        : null
      : commitments.every((value) => value <= 3);

  return {
    openToTargetAudience,
    noRequiredMembership:
      membershipRequired == null ? null : membershipRequired === false,
    trialAvailable: null,
    hoursInTwoOrMoreBands: null,
    commitmentAtMostThreeMonths:
      commitmentAtMostThreeMonths === false ? false : commitmentAtMostThreeMonths,
  };
}

export function offerToPriceInput(offer: CiPricingOffer): PriceOfferInput {
  const payload = offer.raw_payload;
  const payloadRecord =
    payload && typeof payload === "object" && !Array.isArray(payload)
      ? (payload as Record<string, unknown>)
      : {};
  const groupSize =
    typeof payloadRecord.group_size === "number" ? payloadRecord.group_size : null;
  const priceIsGroupTotal = payloadRecord.price_is_group_total === true;
  const isPromo = payloadRecord.is_promo === true;
  const isFreeTrial =
    payloadRecord.is_free_trial === true ||
    (offer.regular_price === 0 && (offer.notes ?? "").toLowerCase().includes("trial"));

  return {
    id: offer.id,
    regularPrice: toNumber(offer.regular_price),
    lessonsPerPackage: offer.lessons_per_package,
    durationMinutes: offer.duration_minutes,
    sessionsPerWeek: toNumber(offer.sessions_per_week),
    advertisedMonthlyPrice: toNumber(offer.effective_monthly_price),
    groupSize,
    priceIsGroupTotal,
    lessonType: offer.lesson_type,
    audience: offer.audience,
    memberRequired: offer.member_required,
    evidenceStatus: asStatus(offer.evidence_status),
    isPromo,
    validFrom: offer.valid_from,
    validTo: offer.valid_to,
    asOfDate: offer.as_of_date,
    isComparableM1: offer.is_comparable_m1,
    isComparableM2: offer.is_comparable_m2,
    isFreeTrial,
  };
}

function dcsFieldsFor(input: {
  programs: CiProgram[];
  offers: CiPricingOffer[];
  facility: CiFacility | null;
  competitor: CiCompetitor;
}): DcsField[] {
  const fields: DcsField[] = [];
  if (input.programs.length === 0) {
    fields.push({
      block: "programs",
      status: "unknown",
      observedAt: null,
      expiresAt: null,
    });
  } else {
    for (const program of input.programs) {
      fields.push({
        block: "programs",
        status: asStatus(program.evidence_status),
        observedAt: program.updated_at,
        expiresAt: null,
      });
    }
  }

  if (input.offers.length === 0) {
    fields.push({
      block: "prices",
      status: "unknown",
      observedAt: null,
      expiresAt: null,
    });
  } else {
    for (const offer of input.offers) {
      fields.push({
        block: "prices",
        status: asStatus(offer.evidence_status),
        observedAt: offer.as_of_date,
        expiresAt: offer.valid_to,
      });
    }
  }

  fields.push({
    block: "capacity",
    status: "unknown",
    observedAt: null,
    expiresAt: null,
  });

  fields.push({
    block: "locationAccess",
    status:
      input.facility?.geocode_status === "pending"
        ? "unknown"
        : input.facility
          ? "reported"
          : "unknown",
    observedAt: input.facility?.updated_at ?? null,
    expiresAt: null,
  });

  fields.push({
    block: "reputation",
    status: input.competitor.website ? "inferred" : "unknown",
    observedAt: input.competitor.updated_at,
    expiresAt: null,
  });

  return fields;
}

export function scoreFacilityOperator(input: {
  competitor: CiCompetitor;
  facility: CiFacility | null;
  programs: CiProgram[];
  offers: CiPricingOffer[];
  memberships: CiMembership[];
  schedules: CiProgramSchedule[];
  asOfDate: string;
  config?: CompetitiveScoreConfig;
  coveragePct?: number | null;
  anchor?: { latitude: number; longitude: number } | null;
}) {
  const config = input.config ?? DEFAULT_COMPETITIVE_CONFIG;
  const programs = input.programs.filter(
    (program) =>
      program.competitor_id === input.competitor.id &&
      (input.facility == null ||
        program.facility_id == null ||
        program.facility_id === input.facility.id),
  );
  const offers = input.offers.filter(
    (offer) =>
      offer.competitor_id === input.competitor.id &&
      (input.facility == null ||
        offer.facility_id == null ||
        offer.facility_id === input.facility.id),
  );
  const memberships = input.memberships.filter(
    (item) =>
      item.competitor_id === input.competitor.id &&
      (input.facility == null ||
        item.facility_id == null ||
        item.facility_id === input.facility.id),
  );

  const blocks = input.schedules
    .filter((schedule) =>
      programs.some((program) => program.id === schedule.program_id),
    )
    .map((schedule) => ({
      id: schedule.id,
      facilityId: schedule.facility_id ?? input.facility?.id ?? "unknown",
      courtsUsed: schedule.courts_allocated,
      seatsPerCourt: schedule.max_students,
      durationMinutes:
        schedule.start_time && schedule.end_time
          ? minutesBetween(schedule.start_time, schedule.end_time)
          : null,
      weeklyOccurrences: schedule.day_of_week == null ? null : 1,
      dayOfWeek: schedule.day_of_week,
      startTime: schedule.start_time,
      endTime: schedule.end_time,
      segmentKey: "all",
    }));

  return scoreCompetitorSnapshot({
    css: {
      audience: mergeAudience(programs),
      priceOffers: offers.map(offerToPriceInput),
      weeklyTeachingSlots: null,
      access: accessFromRecords(input.competitor, input.facility, memberships),
      reputation: {
        rating: null,
        reviewCount: null,
        commercialChecklist: [
          input.competitor.website ? true : null,
          null,
          programs.length > 0 ? true : null,
          null,
          input.competitor.status === "active" ? true : null,
        ],
      },
      asOfDate: input.asOfDate,
    },
    dcsFields: dcsFieldsFor({
      programs,
      offers,
      facility: input.facility,
      competitor: input.competitor,
    }),
    capacityBlocks: blocks,
    config,
    coveragePct: input.coveragePct ?? null,
    anchor: input.anchor ?? null,
    facility: input.facility
      ? { latitude: input.facility.latitude, longitude: input.facility.longitude }
      : null,
  });
}

function minutesBetween(start: string, end: string): number | null {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  if (![sh, sm, eh, em].every((value) => Number.isFinite(value))) return null;
  const minutes = eh * 60 + em - (sh * 60 + sm);
  return minutes > 0 ? minutes : null;
}

export function facilityAceInput(
  facility: CiFacility,
  hasLessonProgram: boolean | null,
) {
  return {
    courtCount: facility.total_courts,
    category: classifyAceCategory({
      accessType: facility.access_type,
      facilityCategory: facility.facility_category,
      isSchool: facility.is_school,
      indoorCourts: facility.indoor_courts,
      hasLessonProgram,
    }),
  };
}

export function uniqueFacilities(links: CiOperatorFacility[]): string[] {
  return [...new Set(links.map((link) => link.facility_id))];
}
