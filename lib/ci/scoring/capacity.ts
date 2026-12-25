import type {
  AceCategory,
  CapacityBlock,
  CompetitiveScoreConfig,
  CssResult,
} from "@/lib/ci/scoring/types";

export function weeklySlotsFromBlock(block: CapacityBlock): number | null {
  if (
    block.courtsUsed == null ||
    block.seatsPerCourt == null ||
    block.durationMinutes == null ||
    block.weeklyOccurrences == null
  ) {
    return null;
  }
  if (
    block.courtsUsed <= 0 ||
    block.seatsPerCourt <= 0 ||
    block.durationMinutes <= 0 ||
    block.weeklyOccurrences <= 0
  ) {
    return null;
  }
  return (
    block.courtsUsed *
    block.seatsPerCourt *
    (block.durationMinutes / 60) *
    block.weeklyOccurrences
  );
}

function overlapKey(block: CapacityBlock): string {
  return [
    block.facilityId,
    block.dayOfWeek ?? "na",
    block.startTime ?? "na",
    block.endTime ?? "na",
    block.courtsUsed ?? "na",
  ].join("|");
}

export function deduplicatedWeeklySlots(blocks: CapacityBlock[]): {
  slots: number | null;
  unknownBlocks: number;
} {
  if (blocks.length === 0) return { slots: null, unknownBlocks: 0 };

  const byOverlap = new Map<string, CapacityBlock[]>();
  for (const block of blocks) {
    const key = overlapKey(block);
    const list = byOverlap.get(key) ?? [];
    list.push(block);
    byOverlap.set(key, list);
  }

  let total = 0;
  let unknownBlocks = 0;
  let known = 0;
  for (const group of byOverlap.values()) {
    const slotValues = group
      .map((block) => weeklySlotsFromBlock(block))
      .filter((value): value is number => value != null);
    if (slotValues.length === 0) {
      unknownBlocks += group.length;
      continue;
    }
    known += 1;
    total += Math.max(...slotValues);
  }

  if (known === 0) return { slots: null, unknownBlocks };
  return { slots: total, unknownBlocks };
}

export function attractivenessWithoutK(
  css: CssResult,
  config: CompetitiveScoreConfig,
): { q: number | null; qMin: number; qMax: number } {
  const weights = config.cssWeights;
  const denom = 5 * (weights.O + weights.P + weights.A + weights.R);
  const lookup = Object.fromEntries(css.dimensions.map((item) => [item.key, item]));
  const keys = ["O", "P", "A", "R"] as const;

  let min = 0;
  let max = 0;
  let complete = true;
  for (const key of keys) {
    const dim = lookup[key];
    min += weights[key] * dim.min;
    max += weights[key] * dim.max;
    if (dim.score == null) complete = false;
    else {
      // min/max already equal when known
    }
  }

  return {
    q: complete ? min / denom : null,
    qMin: min / denom,
    qMax: max / denom,
  };
}

export function effectiveTeachingCapacity(input: {
  slots: number | null;
  q: number | null;
  qMin: number;
  qMax: number;
  geoFactor: number | null;
}): { ece: number | null; eceMin: number | null; eceMax: number | null } {
  if (input.slots == null || input.geoFactor == null) {
    return { ece: null, eceMin: null, eceMax: null };
  }
  const eceMin = input.slots * input.qMin * input.geoFactor;
  const eceMax = input.slots * input.qMax * input.geoFactor;
  return {
    ece: input.q == null ? null : input.slots * input.q * input.geoFactor,
    eceMin,
    eceMax,
  };
}

export function classifyAceCategory(input: {
  accessType: string | null;
  facilityCategory: string | null;
  isSchool: boolean | null;
  indoorCourts: number | null;
  hasLessonProgram: boolean | null;
}): AceCategory {
  if (input.isSchool === true || input.facilityCategory === "school") {
    if (input.accessType === "restricted" || input.hasLessonProgram === false) {
      if (input.accessType === "community_reservation") return "school_community_access";
      if (input.hasLessonProgram === false && input.accessType !== "community_reservation") {
        return "school_restricted";
      }
    }
    if (input.accessType === "community_reservation" || input.hasLessonProgram === true) {
      return "school_community_access";
    }
    return "unknown";
  }
  if (input.accessType === "residents_only" || input.accessType === "hoa_eligibility_unknown") {
    return "hoa_restricted";
  }
  if (
    input.accessType === "members_only" ||
    input.accessType === "members_and_pay_to_play" ||
    input.accessType === "members_and_nonmembers"
  ) {
    return "private_club_paid_access";
  }
  if (input.accessType === "public" && input.hasLessonProgram === true) {
    return "public_regular_lessons";
  }
  if (input.accessType === "public" && input.hasLessonProgram === false) {
    return "public_free_play";
  }
  if (
    (input.facilityCategory === "club_or_academy" || input.accessType === "program_access") &&
    input.hasLessonProgram === true
  ) {
    return (input.indoorCourts ?? 0) > 0
      ? "commercial_covered_lessons"
      : "commercial_outdoor_lessons";
  }
  return "unknown";
}

export function accessibleCourtEquivalents(
  courts: Array<{ courtCount: number | null; category: AceCategory }>,
  config: CompetitiveScoreConfig,
): { ace: number | null; aceMin: number; aceMax: number; physicalCourts: number | null } {
  let physical: number | null = 0;
  let min = 0;
  let max = 0;
  let unknownCourts = false;
  let unknownPhysical = false;

  for (const court of courts) {
    if (court.courtCount == null) {
      unknownPhysical = true;
      unknownCourts = true;
      continue;
    }
    physical = (physical ?? 0) + court.courtCount;
    const weight = config.aceWeights[court.category];
    if (weight == null) {
      unknownCourts = true;
      min += 0;
      max += court.courtCount * 1;
    } else {
      min += court.courtCount * weight;
      max += court.courtCount * weight;
    }
  }

  return {
    ace: unknownCourts ? null : min,
    aceMin: min,
    aceMax: max,
    physicalCourts: unknownPhysical ? null : physical,
  };
}
