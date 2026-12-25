import { computeBcs, localBcs } from "@/lib/ci/scoring/bcs";
import {
  accessibleCourtEquivalents,
  attractivenessWithoutK,
  classifyAceCategory,
  deduplicatedWeeklySlots,
  effectiveTeachingCapacity,
} from "@/lib/ci/scoring/capacity";
import {
  DEFAULT_COMPETITIVE_CONFIG,
  parseScoreModelConfig,
  validateCompetitiveConfig,
} from "@/lib/ci/scoring/config";
import { computeCss, cssFromKnownScores } from "@/lib/ci/scoring/css";
import { computeCts, geodesicFactor, routingFactor } from "@/lib/ci/scoring/cts";
import { computeDcs } from "@/lib/ci/scoring/dcs";
import { haversineMiles } from "@/lib/ci/scoring/geo";
import {
  costRatio,
  monthlyEquivalent,
  normalizeOffer,
  pricePerHour,
  pricePerLesson,
  priceScoreFromRatio,
  weightedDescriptiveRatio,
} from "@/lib/ci/scoring/normalize";
import type {
  BcsInputs,
  CapacityBlock,
  CompetitiveScoreConfig,
  CssInputs,
  DcsField,
} from "@/lib/ci/scoring/types";

export * from "@/lib/ci/scoring/types";
export {
  DEFAULT_COMPETITIVE_CONFIG,
  parseScoreModelConfig,
  validateCompetitiveConfig,
  computeCss,
  cssFromKnownScores,
  computeCts,
  geodesicFactor,
  routingFactor,
  computeDcs,
  computeBcs,
  localBcs,
  haversineMiles,
  monthlyEquivalent,
  normalizeOffer,
  pricePerHour,
  pricePerLesson,
  costRatio,
  priceScoreFromRatio,
  weightedDescriptiveRatio,
  attractivenessWithoutK,
  effectiveTeachingCapacity,
  deduplicatedWeeklySlots,
  accessibleCourtEquivalents,
  classifyAceCategory,
};

export function inputDigest(payload: unknown): string {
  const text = stableStringify(payload);
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function stableStringify(value: unknown): string {
  if (value == null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
    a.localeCompare(b),
  );
  return `{${entries
    .map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`)
    .join(",")}}`;
}

export function scoreCompetitorSnapshot(input: {
  css: CssInputs;
  dcsFields: DcsField[];
  capacityBlocks: CapacityBlock[];
  config?: CompetitiveScoreConfig;
  coveragePct?: number | null;
  anchor?: { latitude: number; longitude: number } | null;
  facility?: { latitude: number | null; longitude: number | null } | null;
  driveTimeMinutes?: number | null;
  bcs?: BcsInputs | null;
}) {
  const config = input.config ?? DEFAULT_COMPETITIVE_CONFIG;
  const capacity = deduplicatedWeeklySlots(input.capacityBlocks);
  const cssInputs: CssInputs = {
    ...input.css,
    weeklyTeachingSlots:
      input.css.weeklyTeachingSlots ?? capacity.slots,
  };
  const css = computeCss(cssInputs, config);
  const distance =
    input.anchor &&
    input.facility?.latitude != null &&
    input.facility.longitude != null
      ? haversineMiles(
          input.anchor.latitude,
          input.anchor.longitude,
          input.facility.latitude,
          input.facility.longitude,
        )
      : null;
  const geo =
    input.driveTimeMinutes != null
      ? routingFactor(input.driveTimeMinutes, distance, config)
      : geodesicFactor(distance, config);
  const cts = computeCts(css, geo);
  const q = attractivenessWithoutK(css, config);
  const ece = effectiveTeachingCapacity({
    slots: cssInputs.weeklyTeachingSlots,
    q: q.q,
    qMin: q.qMin,
    qMax: q.qMax,
    geoFactor: geo.factor,
  });
  const dcs = computeDcs(
    input.dcsFields,
    config,
    input.css.asOfDate,
    input.coveragePct ?? null,
  );
  const bcs = input.bcs ? computeBcs(input.bcs) : null;

  const result = {
    css,
    cts,
    q,
    ece,
    dcs,
    bcs,
    geo,
    capacity,
  };

  return {
    ...result,
    digest: inputDigest({
      css: cssInputs,
      dcsFields: input.dcsFields,
      capacityBlocks: input.capacityBlocks,
      config,
      coveragePct: input.coveragePct ?? null,
      anchor: input.anchor ?? null,
      facility: input.facility ?? null,
      driveTimeMinutes: input.driveTimeMinutes ?? null,
    }),
  };
}
