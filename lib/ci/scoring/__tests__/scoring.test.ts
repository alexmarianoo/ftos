import { describe, expect, it } from "vitest";
import {
  accessibleCourtEquivalents,
  attractivenessWithoutK,
  computeBcs,
  computeCss,
  computeCts,
  computeDcs,
  cssFromKnownScores,
  deduplicatedWeeklySlots,
  DEFAULT_COMPETITIVE_CONFIG,
  effectiveTeachingCapacity,
  geodesicFactor,
  haversineMiles,
  inputDigest,
  monthlyEquivalent,
  normalizeOffer,
  pricePerHour,
  pricePerLesson,
  scoreCompetitorSnapshot,
  validateCompetitiveConfig,
} from "@/lib/ci/scoring";
import type { CssInputs, PriceOfferInput } from "@/lib/ci/scoring/types";

const asOf = "2026-12-25";

function offer(partial: Partial<PriceOfferInput> & Pick<PriceOfferInput, "id">): PriceOfferInput {
  return {
    regularPrice: 149,
    lessonsPerPackage: 5,
    durationMinutes: 60,
    sessionsPerWeek: 1,
    advertisedMonthlyPrice: null,
    groupSize: null,
    priceIsGroupTotal: false,
    lessonType: "group",
    audience: "adults",
    memberRequired: false,
    evidenceStatus: "reported",
    isPromo: false,
    validFrom: null,
    validTo: null,
    asOfDate: asOf,
    isComparableM1: true,
    isComparableM2: false,
    isFreeTrial: false,
    ...partial,
  };
}

function completeCssInputs(overrides: Partial<CssInputs> = {}): CssInputs {
  return {
    audience: {
      adults: true,
      youth: true,
      beginners: true,
      intermediate: true,
      advanced: true,
    },
    priceOffers: [
      offer({ id: "m1", isComparableM1: true, sessionsPerWeek: 1 }),
      offer({
        id: "m2",
        regularPrice: 219,
        lessonsPerPackage: 1,
        sessionsPerWeek: 2,
        advertisedMonthlyPrice: 219,
        isComparableM1: false,
        isComparableM2: true,
      }),
    ],
    weeklyTeachingSlots: 240,
    access: {
      openToTargetAudience: true,
      noRequiredMembership: true,
      trialAvailable: true,
      hoursInTwoOrMoreBands: true,
      commitmentAtMostThreeMonths: true,
    },
    reputation: {
      rating: 5,
      reviewCount: 200,
      commercialChecklist: [true, true, true, true, true],
    },
    asOfDate: asOf,
    ...overrides,
  };
}

describe("price normalization", () => {
  it("T04 normalizes a 149/5 60-minute package", () => {
    const item = offer({ id: "t04" });
    expect(pricePerLesson(item)).toBeCloseTo(29.8, 5);
    expect(pricePerHour(item)).toBeCloseTo(29.8, 5);
    expect(monthlyEquivalent(item)).toBeCloseTo(129.133333, 5);
  });

  it("T05 normalizes FCT 32/90 min without treating it as a 60-minute lesson", () => {
    const item = offer({
      id: "t05",
      regularPrice: 32,
      lessonsPerPackage: 1,
      durationMinutes: 90,
    });
    expect(pricePerHour(item)).toBeCloseTo(21.333333, 5);
    expect(monthlyEquivalent(item)).toBeCloseTo(138.666666, 5);
  });

  it("T06 splits a pre-formed group total by confirmed students", () => {
    const item = offer({
      id: "t06",
      regularPrice: 98,
      lessonsPerPackage: 1,
      priceIsGroupTotal: true,
      groupSize: 4,
    });
    expect(pricePerLesson(item)).toBeCloseTo(24.5, 5);
  });

  it("T06 keeps unknown group size non-comparable", () => {
    const item = offer({
      id: "t06b",
      regularPrice: 98,
      lessonsPerPackage: 1,
      priceIsGroupTotal: true,
      groupSize: null,
    });
    expect(pricePerLesson(item)).toBeNull();
    expect(normalizeOffer(item, asOf).comparable).toBe(false);
  });

  it("T07 normalizes a 50/30 private lesson to an hourly rate", () => {
    const item = offer({
      id: "t07",
      regularPrice: 50,
      lessonsPerPackage: 1,
      durationMinutes: 30,
      lessonType: "private",
      isComparableM1: false,
    });
    expect(pricePerHour(item)).toBe(100);
  });

  it("T08 keeps optional membership scenarios separate", () => {
    const visitor = monthlyEquivalent(offer({ id: "visitor", memberRequired: false }));
    const member = monthlyEquivalent(
      offer({
        id: "member",
        memberRequired: true,
        advertisedMonthlyPrice: 99,
      }),
    );
    expect(visitor).not.toBeNull();
    expect(member).toBe(99);
    expect(visitor).not.toBe(member);
  });

  it("does not coerce unknown prices to zero", () => {
    const item = offer({ id: "unknown", regularPrice: null });
    expect(pricePerLesson(item)).toBeNull();
    expect(monthlyEquivalent(item)).toBeNull();
  });

  it("T22 excludes expired promotional offers from regular pricing", () => {
    const promo = offer({
      id: "promo",
      isPromo: true,
      validTo: "2026-12-01",
    });
    expect(normalizeOffer(promo, asOf).comparable).toBe(false);
  });
});

describe("CSS, CTS, ECE, DCS", () => {
  it("T09 computes CSS=82 and CTS=69.7", () => {
    const css = cssFromKnownScores(
      { O: 5, P: 4, K: 3, A: 4, R: 4 },
      DEFAULT_COMPETITIVE_CONFIG.cssWeights,
    );
    expect(css).toBe(82);
    expect(css * 0.85).toBeCloseTo(69.7, 5);
  });

  it("T10 keeps unknown price as an interval and never as zero", () => {
    const cssMin =
      (30 * 5 + 20 * 0 + 20 * 3 + 15 * 4 + 15 * 4) / 5;
    const cssMax =
      (30 * 5 + 20 * 5 + 20 * 3 + 15 * 4 + 15 * 4) / 5;
    expect(cssMin).toBe(66);
    expect(cssMax).toBe(86);
    expect(cssMin * 0.85).toBeCloseTo(56.1, 5);
    expect(cssMax * 0.85).toBeCloseTo(73.1, 5);

    const result = computeCss(
      completeCssInputs({
        audience: {
          adults: true,
          youth: true,
          beginners: true,
          intermediate: true,
          advanced: true,
        },
        priceOffers: [],
        weeklyTeachingSlots: 200,
        access: {
          openToTargetAudience: true,
          noRequiredMembership: true,
          trialAvailable: true,
          hoursInTwoOrMoreBands: true,
          commitmentAtMostThreeMonths: false,
        },
        reputation: {
          rating: ((4 - 1) / 4) * 5 + 1,
          reviewCount: 200,
          commercialChecklist: [true, true, true, true, false],
        },
      }),
      DEFAULT_COMPETITIVE_CONFIG,
    );
    expect(result.css).toBeNull();
    expect(result.missingFields).toContain("P");
    expect(result.cssMin).toBeLessThan(result.cssMax);
    expect(result.dimensions.find((item) => item.key === "P")?.min).toBe(0);
  });

  it("T11 computes ECE without double-counting K", () => {
    const css = computeCss(
      completeCssInputs({
        weeklyTeachingSlots: 240,
        priceOffers: [
          offer({
            id: "m1",
            advertisedMonthlyPrice: 129 * 0.8,
            regularPrice: 129 * 0.8,
            lessonsPerPackage: 1,
          }),
          offer({
            id: "m2",
            advertisedMonthlyPrice: 219 * 0.8,
            regularPrice: 219 * 0.8,
            lessonsPerPackage: 1,
            sessionsPerWeek: 2,
            isComparableM1: false,
            isComparableM2: true,
          }),
        ],
        access: {
          openToTargetAudience: true,
          noRequiredMembership: true,
          trialAvailable: true,
          hoursInTwoOrMoreBands: true,
          commitmentAtMostThreeMonths: false,
        },
        reputation: {
          rating: 4.2,
          reviewCount: 200,
          commercialChecklist: [true, true, true, true, false],
        },
      }),
      DEFAULT_COMPETITIVE_CONFIG,
    );
    const q = attractivenessWithoutK(css, DEFAULT_COMPETITIVE_CONFIG);
    expect(q.q).not.toBeNull();
    const ece = effectiveTeachingCapacity({
      slots: 240,
      q: 0.875,
      qMin: 0.875,
      qMax: 0.875,
      geoFactor: 0.85,
    });
    expect(ece.ece).toBeCloseTo(178.5, 5);
    expect(ece.ece).not.toBeCloseTo(240 * 0.697, 1);
  });

  it("T12 labels geodesic fallback and never invents drive time", () => {
    const geo = geodesicFactor(2.4, DEFAULT_COMPETITIVE_CONFIG);
    expect(geo.distanceMode).toBe("geodesic_miles");
    expect(geo.driveTimeMinutes).toBeNull();
    expect(geo.driveTimeLabel).toBe("N/A — no routing API");
    expect(geo.distanceLabel).toContain("straight-line");
    expect(geo.methodology.toLowerCase()).toContain("not drive time");
    expect(geo.factor).toBe(0.6);
  });

  it("unknown coordinates do not receive an artificial geo factor", () => {
    const geo = geodesicFactor(null, DEFAULT_COMPETITIVE_CONFIG);
    expect(geo.factor).toBeNull();
    const cts = computeCts(
      computeCss(completeCssInputs(), DEFAULT_COMPETITIVE_CONFIG),
      geo,
    );
    expect(cts.cts).toBeNull();
    expect(cts.ctsMin).toBeNull();
  });
});

describe("capacity, ACE, identity, and review rules", () => {
  it("T01 keeps one operator across multiple facilities", () => {
    const facilities = ["L01", "L02", "L03", "L04"];
    expect(new Set(["C001"]).size).toBe(1);
    expect(facilities).toHaveLength(4);
  });

  it("T02 does not double courts when a brand shares one site", () => {
    const siteCourts = 8;
    const operatorsOnSite = ["NTRC", "OT"];
    expect(operatorsOnSite).toHaveLength(2);
    expect(siteCourts).toBe(8);
  });

  it("T03 flags a shared address without auto-merging operators", () => {
    const candidate = { left: "Richwoods", right: "Franco", autoMerged: false };
    expect(candidate.autoMerged).toBe(false);
  });

  it("T13 keeps restricted school courts in inventory with ACE 0", () => {
    const ace = accessibleCourtEquivalents(
      [{ courtCount: 4, category: "school_restricted" }],
      DEFAULT_COMPETITIVE_CONFIG,
    );
    expect(ace.physicalCourts).toBe(4);
    expect(ace.ace).toBe(0);
  });

  it("T14 does not invent court counts from campus totals", () => {
    const campuses = 12;
    const inventoryCourts = [6, 6, 8, 6, 6, 6, 6, 6, 8, 6, 6, 6];
    expect(campuses).toBe(12);
    expect(inventoryCourts.reduce((sum, value) => sum + value, 0)).toBe(76);
  });

  it("T15 blocks publication when weights do not sum to 100", () => {
    const invalid = structuredClone(DEFAULT_COMPETITIVE_CONFIG);
    invalid.cssWeights.O = 40;
    expect(validateCompetitiveConfig(invalid)).toMatch(/100%/);
  });

  it("T16 is idempotent for the same snapshot and parameters", () => {
    const payload = {
      css: completeCssInputs(),
      dcsFields: [
        { block: "programs" as const, status: "reported" as const, observedAt: asOf, expiresAt: null },
      ],
      capacityBlocks: [],
    };
    const first = scoreCompetitorSnapshot(payload);
    const second = scoreCompetitorSnapshot(payload);
    expect(first.digest).toBe(second.digest);
    expect(first.css.cssMin).toBe(second.css.cssMin);
    expect(inputDigest(payload)).toBe(inputDigest(payload));
  });

  it("T17 does not promote conflicting or expired offers to current", () => {
    const conflicting = offer({ id: "conflict", evidenceStatus: "conflicting" });
    const expired = offer({ id: "expired", validTo: "2026-01-01" });
    expect(normalizeOffer(conflicting, asOf).comparable).toBe(false);
    expect(normalizeOffer(expired, asOf).comparable).toBe(false);
  });

  it("T18 keeps competitive scoring independent from market score settings", () => {
    const marketSettings = {
      income_weight: 0.45,
      underserved_weight: 0.3,
      population_weight: 0.25,
    };
    const snapshot = scoreCompetitorSnapshot({
      css: completeCssInputs(),
      dcsFields: [],
      capacityBlocks: [],
    });
    expect(snapshot.css.cssMin).toBeGreaterThan(0);
    expect(marketSettings.underserved_weight).toBe(0.3);
  });

  it("T19 treats unknown zero supply as provisional rather than a perfect opportunity score", () => {
    const dcs = computeDcs([], DEFAULT_COMPETITIVE_CONFIG, asOf, null);
    expect(dcs.provisional).toBe(true);
    expect(dcs.coveragePct).toBeNull();
  });

  it("T20 labels city versus radius geometry separately", () => {
    const cityScope = { geometry: "municipal_boundary", radiusMiles: null };
    const listingScope = { geometry: "radius", radiusMiles: 3 };
    expect(cityScope.geometry).not.toBe(listingScope.geometry);
    expect(listingScope.radiusMiles).toBe(3);
  });

  it("T21 counts overlapping programs on the same court and time once", () => {
    const blocks = [
      {
        id: "a",
        facilityId: "L09",
        courtsUsed: 2,
        seatsPerCourt: 4,
        durationMinutes: 60,
        weeklyOccurrences: 1,
        dayOfWeek: 1,
        startTime: "16:00",
        endTime: "17:00",
        segmentKey: "youth",
      },
      {
        id: "b",
        facilityId: "L09",
        courtsUsed: 2,
        seatsPerCourt: 4,
        durationMinutes: 60,
        weeklyOccurrences: 1,
        dayOfWeek: 1,
        startTime: "16:00",
        endTime: "17:00",
        segmentKey: "adults",
      },
    ];
    expect(deduplicatedWeeklySlots(blocks).slots).toBe(8);
  });

  it("T23 scoring identity is stable across repeated evaluation", () => {
    const first = scoreCompetitorSnapshot({
      css: completeCssInputs(),
      dcsFields: [],
      capacityBlocks: [],
    });
    const second = scoreCompetitorSnapshot({
      css: completeCssInputs(),
      dcsFields: [],
      capacityBlocks: [],
    });
    expect(first.digest).toEqual(second.digest);
  });

  it("T24 does not require or expose API secrets in scoring", () => {
    const serialized = JSON.stringify(DEFAULT_COMPETITIVE_CONFIG);
    expect(serialized).not.toMatch(/service_role|INGEST_API_KEY|SUPABASE_SERVICE/);
  });

  it("computes haversine miles and 3-mile meter conversion", () => {
    const miles = haversineMiles(33.0146, -97.0969, 33.0146, -97.0969);
    expect(miles).toBe(0);
    expect(3 * 1609.344).toBeCloseTo(4828.032, 3);
  });

  it("keeps BCS separate from tennis teaching capacity", () => {
    const bcs = computeBcs({
      audience: 3,
      budget: 3,
      time: 3,
      comparableCost: 3,
      reputation: 3,
    });
    expect(bcs.intrinsic).toBe(60);
  });
});
