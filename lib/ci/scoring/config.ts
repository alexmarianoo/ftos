import type { CompetitiveScoreConfig } from "@/lib/ci/scoring/types";
import type { Json } from "@/lib/database.types";

export type { CompetitiveScoreConfig };

export const PRD_GEODESIC_BANDS = [
  { maxMiles: 1, factor: 1 },
  { maxMiles: 2, factor: 0.85 },
  { maxMiles: 3, factor: 0.6 },
  { maxMiles: 5, factor: 0.35 },
  { maxMiles: 10, factor: 0.15 },
] as const;

export const PRD_ROUTING_BANDS = [
  { maxMinutes: 5, factor: 1 },
  { maxMinutes: 10, factor: 0.85 },
  { maxMinutes: 15, factor: 0.6 },
  { maxMinutes: 20, factor: 0.35 },
  { maxMinutes: 30, factor: 0.15 },
] as const;

export const DEFAULT_COMPETITIVE_CONFIG: CompetitiveScoreConfig = {
  cssWeights: { O: 30, P: 20, K: 20, A: 15, R: 15 },
  audienceWeights: {
    adults: 25,
    youth: 25,
    beginners: 20,
    intermediate: 15,
    advanced: 15,
  },
  fastTennis: {
    m1MonthlyUsd: 129,
    m2MonthlyUsd: 219,
    mixM1: 0.75,
    mixM2: 0.25,
    targetOccupancyHypothesis: 0.8,
  },
  defaultRadiusMiles: 3,
  geodesicDecay: {
    mode: "geodesic_miles",
    bands: [...PRD_GEODESIC_BANDS],
    beyondMaxFactor: 0.05,
  },
  routingDecay: {
    mode: "drive_time_minutes",
    bands: [...PRD_ROUTING_BANDS],
    beyondMaxFactor: 0.05,
  },
  dcsThresholds: {
    minDcsScore: 70,
    minVerifiedCoveragePct: 80,
  },
  dcsBlockWeights: {
    programs: 20,
    prices: 20,
    capacity: 25,
    locationAccess: 20,
    reputation: 15,
  },
  aceWeights: {
    commercial_covered_lessons: 1,
    commercial_outdoor_lessons: 0.8,
    private_club_paid_access: 0.8,
    public_regular_lessons: 0.7,
    public_free_play: 0.5,
    hoa_restricted: 0.3,
    school_community_access: 0.3,
    school_restricted: 0,
    unknown: null,
  },
  reviewVolumeReference: 200,
};

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

export function parseScoreModelConfig(raw: unknown): CompetitiveScoreConfig {
  const config = structuredClone(DEFAULT_COMPETITIVE_CONFIG);
  const root = asRecord(raw);
  if (!root) return config;

  const css = asRecord(root.css_weights);
  if (css) {
    config.cssWeights = {
      O: asNumber(css.O) ?? config.cssWeights.O,
      P: asNumber(css.P) ?? config.cssWeights.P,
      K: asNumber(css.K) ?? config.cssWeights.K,
      A: asNumber(css.A) ?? config.cssWeights.A,
      R: asNumber(css.R) ?? config.cssWeights.R,
    };
  }

  const ft = asRecord(root.fast_tennis);
  if (ft) {
    config.fastTennis = {
      m1MonthlyUsd: asNumber(ft.m1_monthly_usd) ?? config.fastTennis.m1MonthlyUsd,
      m2MonthlyUsd: asNumber(ft.m2_monthly_usd) ?? config.fastTennis.m2MonthlyUsd,
      mixM1: asNumber(ft.mix_m1) ?? config.fastTennis.mixM1,
      mixM2: asNumber(ft.mix_m2) ?? config.fastTennis.mixM2,
      targetOccupancyHypothesis:
        asNumber(ft.target_occupancy_hypothesis) ??
        config.fastTennis.targetOccupancyHypothesis,
    };
  }

  const radius = asNumber(root.default_radius_miles);
  if (radius != null) config.defaultRadiusMiles = radius;

  const geo = asRecord(root.geo_decay);
  if (geo && Array.isArray(geo.bands)) {
    const bands = geo.bands
      .map((band) => asRecord(band))
      .filter((band): band is Record<string, unknown> => band != null)
      .map((band) => ({
        maxMiles: asNumber(band.max_miles) ?? undefined,
        maxMinutes: asNumber(band.max_minutes) ?? undefined,
        factor: asNumber(band.factor) ?? 0,
      }));
    if (bands.length > 0) {
      config.geodesicDecay = {
        mode: "geodesic_miles",
        bands,
        beyondMaxFactor:
          asNumber(geo.beyond_max_factor) ?? config.geodesicDecay.beyondMaxFactor,
      };
    }
  }

  const dcs = asRecord(root.dcs_thresholds);
  if (dcs) {
    config.dcsThresholds = {
      minDcsScore: asNumber(dcs.min_dcs_score) ?? config.dcsThresholds.minDcsScore,
      minVerifiedCoveragePct:
        asNumber(dcs.min_verified_coverage_pct) ??
        config.dcsThresholds.minVerifiedCoveragePct,
    };
  }

  return config;
}

export function cssWeightTotal(weights: CompetitiveScoreConfig["cssWeights"]): number {
  return weights.O + weights.P + weights.K + weights.A + weights.R;
}

export function audienceWeightTotal(
  weights: CompetitiveScoreConfig["audienceWeights"],
): number {
  return (
    weights.adults +
    weights.youth +
    weights.beginners +
    weights.intermediate +
    weights.advanced
  );
}

export function validateCompetitiveConfig(
  config: CompetitiveScoreConfig,
): string | null {
  if (Math.abs(cssWeightTotal(config.cssWeights) - 100) > 0.001) {
    return "CSS dimension weights must sum to 100%.";
  }
  if (Math.abs(audienceWeightTotal(config.audienceWeights) - 100) > 0.001) {
    return "Audience overlap weights must sum to 100%.";
  }
  if (Math.abs(config.fastTennis.mixM1 + config.fastTennis.mixM2 - 1) > 0.001) {
    return "Fast Tennis frequency mix must sum to 1.";
  }
  if (config.fastTennis.m1MonthlyUsd <= 0 || config.fastTennis.m2MonthlyUsd <= 0) {
    return "Fast Tennis M1 and M2 prices must be greater than zero.";
  }
  if (config.defaultRadiusMiles <= 0) {
    return "Default radius must be greater than zero.";
  }
  return null;
}

export function serializeScoreModelConfig(config: CompetitiveScoreConfig): Json {
  return {
    css_weights: { ...config.cssWeights },
    audience_weights: { ...config.audienceWeights },
    fast_tennis: {
      m1_monthly_usd: config.fastTennis.m1MonthlyUsd,
      m2_monthly_usd: config.fastTennis.m2MonthlyUsd,
      mix_m1: config.fastTennis.mixM1,
      mix_m2: config.fastTennis.mixM2,
      target_occupancy_hypothesis: config.fastTennis.targetOccupancyHypothesis,
    },
    default_radius_miles: config.defaultRadiusMiles,
    geo_decay: {
      mode: config.geodesicDecay.mode,
      bands: config.geodesicDecay.bands.map((band) => ({
        max_miles: band.maxMiles ?? null,
        factor: band.factor,
      })),
      beyond_max_factor: config.geodesicDecay.beyondMaxFactor,
    },
    routing_decay: {
      mode: config.routingDecay.mode,
      bands: config.routingDecay.bands.map((band) => ({
        max_minutes: band.maxMinutes ?? null,
        factor: band.factor,
      })),
      beyond_max_factor: config.routingDecay.beyondMaxFactor,
    },
    dcs_thresholds: {
      min_dcs_score: config.dcsThresholds.minDcsScore,
      min_verified_coverage_pct: config.dcsThresholds.minVerifiedCoveragePct,
    },
    dcs_block_weights: { ...config.dcsBlockWeights },
    ace_weights: { ...config.aceWeights },
    review_volume_reference: config.reviewVolumeReference,
  };
}
