import {
  costRatio,
  priceScoreFromRatio,
  selectLowestRegularOffer,
} from "@/lib/ci/scoring/normalize";
import type {
  AccessConditions,
  AudienceCoverage,
  CompetitiveScoreConfig,
  CssInputs,
  CssResult,
  DimensionBreakdown,
  NullableScore,
  ReputationInputs,
} from "@/lib/ci/scoring/types";

function clampScore(value: number): number {
  return Math.min(5, Math.max(0, value));
}

export function audienceScore(
  coverage: AudienceCoverage,
  weights: CompetitiveScoreConfig["audienceWeights"],
): { score: NullableScore; min: number; max: number; explanation: string } {
  const parts: Array<{ key: keyof AudienceCoverage; weight: number }> = [
    { key: "adults", weight: weights.adults },
    { key: "youth", weight: weights.youth },
    { key: "beginners", weight: weights.beginners },
    { key: "intermediate", weight: weights.intermediate },
    { key: "advanced", weight: weights.advanced },
  ];

  let known = 0;
  let unknownWeight = 0;
  const notes: string[] = [];
  for (const part of parts) {
    const value = coverage[part.key];
    if (value === true) {
      known += part.weight;
      notes.push(`${part.key}=confirmed`);
    } else if (value === false) {
      notes.push(`${part.key}=not served`);
    } else {
      unknownWeight += part.weight;
      notes.push(`${part.key}=unknown`);
    }
  }

  const min = (5 * known) / 100;
  const max = (5 * (known + unknownWeight)) / 100;
  return {
    score: unknownWeight === 0 ? min : null,
    min,
    max,
    explanation: `Audience overlap uses confirmed Fast Tennis segments. ${notes.join(", ")}.`,
  };
}

export function capacityScore(weeklySlots: number | null): {
  score: NullableScore;
  min: number;
  max: number;
  explanation: string;
} {
  if (weeklySlots == null) {
    return {
      score: null,
      min: 0,
      max: 5,
      explanation:
        "Teaching capacity is unknown because no reliable weekly schedule or slot count is available.",
    };
  }
  if (weeklySlots < 0) {
    return {
      score: null,
      min: 0,
      max: 5,
      explanation: "Teaching capacity is invalid and treated as unknown.",
    };
  }
  let score = 0;
  if (weeklySlots === 0) score = 0;
  else if (weeklySlots <= 50) score = 1;
  else if (weeklySlots <= 150) score = 2;
  else if (weeklySlots <= 300) score = 3;
  else if (weeklySlots <= 600) score = 4;
  else score = 5;
  return {
    score,
    min: score,
    max: score,
    explanation: `${weeklySlots} verified weekly 60-minute teaching slots map to capacity score ${score}.`,
  };
}

export function accessScore(access: AccessConditions): {
  score: NullableScore;
  min: number;
  max: number;
  explanation: string;
} {
  const values = [
    access.openToTargetAudience,
    access.noRequiredMembership,
    access.trialAvailable,
    access.hoursInTwoOrMoreBands,
    access.commitmentAtMostThreeMonths,
  ];
  let known = 0;
  let unknown = 0;
  for (const value of values) {
    if (value === true) known += 1;
    else if (value == null) unknown += 1;
  }
  return {
    score: unknown === 0 ? known : null,
    min: known,
    max: known + unknown,
    explanation: `Access score counts verified yes conditions. Known yes=${known}, unknown=${unknown}.`,
  };
}

export function reputationScore(
  inputs: ReputationInputs,
  reviewVolumeReference: number,
): { score: NullableScore; min: number; max: number; explanation: string } {
  const quality =
    inputs.rating == null
      ? null
      : clampScore(((inputs.rating - 1) / 4) * 5);
  const volume =
    inputs.reviewCount == null
      ? null
      : clampScore(
          (Math.log1p(inputs.reviewCount) / Math.log1p(reviewVolumeReference)) * 5,
        );
  const knownCommercial = inputs.commercialChecklist.filter((item) => item != null);
  const commercial =
    knownCommercial.length === 0
      ? null
      : knownCommercial.filter((item) => item === true).length *
        (5 / Math.max(inputs.commercialChecklist.length, 1));

  const parts: Array<{ weight: number; value: number | null }> = [
    { weight: 0.5, value: quality },
    { weight: 0.25, value: volume },
    { weight: 0.25, value: commercial },
  ];

  let min = 0;
  let max = 0;
  let unknown = false;
  for (const part of parts) {
    if (part.value == null) {
      unknown = true;
      max += part.weight * 5;
    } else {
      min += part.weight * part.value;
      max += part.weight * part.value;
    }
  }

  return {
    score: unknown ? null : min,
    min,
    max,
    explanation:
      "Reputation combines rating quality (50%), review volume (25%), and commercial evidence (25%). Missing authorized review data stays unknown.",
  };
}

export function priceDimension(
  inputs: CssInputs,
  config: CompetitiveScoreConfig,
): {
  score: NullableScore;
  min: number;
  max: number;
  explanation: string;
  selectedM1OfferId: string | null;
  selectedM2OfferId: string | null;
  priceRatioM1: number | null;
  priceRatioM2: number | null;
} {
  const m1 = selectLowestRegularOffer(inputs.priceOffers, inputs.asOfDate, "m1");
  const m2 = selectLowestRegularOffer(inputs.priceOffers, inputs.asOfDate, "m2");
  const monthlyM1 = m1?.monthly ?? null;
  const monthlyM2 = m2?.monthly ?? null;
  const ratioM1 = costRatio(monthlyM1, config.fastTennis.m1MonthlyUsd);
  const ratioM2 = costRatio(monthlyM2, config.fastTennis.m2MonthlyUsd);
  const p1 = priceScoreFromRatio(ratioM1);
  const p2 = priceScoreFromRatio(ratioM2);

  if (p1 == null && p2 == null) {
    return {
      score: null,
      min: 0,
      max: 5,
      explanation:
        "No regular comparable group offer is available for Fast Tennis M1 or M2, so price competitiveness is unknown.",
      selectedM1OfferId: null,
      selectedM2OfferId: null,
      priceRatioM1: null,
      priceRatioM2: null,
    };
  }

  const mix1 = config.fastTennis.mixM1;
  const mix2 = config.fastTennis.mixM2;
  const min = (p1 ?? 0) * mix1 + (p2 ?? 0) * mix2;
  const max = (p1 ?? 5) * mix1 + (p2 ?? 5) * mix2;
  const complete = p1 != null && p2 != null;
  const score = complete ? mix1 * p1 + mix2 * p2 : null;

  return {
    score,
    min,
    max,
    explanation: complete
      ? `Price score uses ${Math.round(mix1 * 100)}/${Math.round(mix2 * 100)} mix of M1 and M2 cost-ratio bands.`
      : `Only ${p1 != null ? "M1" : "M2"} is known. The missing frequency stays in the [${min.toFixed(2)}, ${max.toFixed(2)}] interval and is not imputed.`,
    selectedM1OfferId: m1?.offer.id ?? null,
    selectedM2OfferId: m2?.offer.id ?? null,
    priceRatioM1: ratioM1,
    priceRatioM2: ratioM2,
  };
}

function contribution(weight: number, score: number): number {
  return (weight * score) / 5;
}

export function computeCss(
  inputs: CssInputs,
  config: CompetitiveScoreConfig,
): CssResult {
  const o = audienceScore(inputs.audience, config.audienceWeights);
  const p = priceDimension(inputs, config);
  const k = capacityScore(inputs.weeklyTeachingSlots);
  const a = accessScore(inputs.access);
  const r = reputationScore(inputs.reputation, config.reviewVolumeReference);

  const dimensions: DimensionBreakdown[] = [
    {
      key: "O",
      label: "Audience & Value Proposition",
      weight: config.cssWeights.O,
      score: o.score,
      min: o.min,
      max: o.max,
      explanation: o.explanation,
    },
    {
      key: "P",
      label: "Price Competitiveness",
      weight: config.cssWeights.P,
      score: p.score,
      min: p.min,
      max: p.max,
      explanation: p.explanation,
    },
    {
      key: "K",
      label: "Teaching Capacity",
      weight: config.cssWeights.K,
      score: k.score,
      min: k.min,
      max: k.max,
      explanation: k.explanation,
    },
    {
      key: "A",
      label: "Access & Enrollment",
      weight: config.cssWeights.A,
      score: a.score,
      min: a.min,
      max: a.max,
      explanation: a.explanation,
    },
    {
      key: "R",
      label: "Reputation & Commercial Strength",
      weight: config.cssWeights.R,
      score: r.score,
      min: r.min,
      max: r.max,
      explanation: r.explanation,
    },
  ];

  const cssMin = dimensions.reduce(
    (sum, item) => sum + contribution(item.weight, item.min),
    0,
  );
  const cssMax = dimensions.reduce(
    (sum, item) => sum + contribution(item.weight, item.max),
    0,
  );
  const missingFields = dimensions
    .filter((item) => item.score == null)
    .map((item) => item.key);
  const unknownWeight = dimensions
    .filter((item) => item.score == null)
    .reduce((sum, item) => sum + item.weight, 0);
  const css =
    missingFields.length === 0
      ? dimensions.reduce(
          (sum, item) => sum + contribution(item.weight, item.score ?? 0),
          0,
        )
      : null;

  return {
    css,
    cssMin,
    cssMax,
    completenessPct: 100 - unknownWeight,
    dimensions,
    missingFields,
    selectedM1OfferId: p.selectedM1OfferId,
    selectedM2OfferId: p.selectedM2OfferId,
    priceRatioM1: p.priceRatioM1,
    priceRatioM2: p.priceRatioM2,
  };
}

export function cssFromKnownScores(
  scores: { O: number; P: number; K: number; A: number; R: number },
  weights: CompetitiveScoreConfig["cssWeights"],
): number {
  return (
    contribution(weights.O, scores.O) +
    contribution(weights.P, scores.P) +
    contribution(weights.K, scores.K) +
    contribution(weights.A, scores.A) +
    contribution(weights.R, scores.R)
  );
}
