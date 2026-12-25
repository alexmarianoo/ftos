import type {
  CompetitiveScoreConfig,
  CssResult,
  CtsResult,
  GeoDecayConfig,
  GeoFactorResult,
} from "@/lib/ci/scoring/types";

export const CTS_BANDS = [
  { min: 0, max: 20, label: "very low" },
  { min: 20, max: 40, label: "low" },
  { min: 40, max: 60, label: "moderate" },
  { min: 60, max: 80, label: "high" },
  { min: 80, max: 100.0001, label: "very high" },
] as const;

function factorFromBands(
  value: number,
  decay: GeoDecayConfig,
  key: "maxMiles" | "maxMinutes",
): number {
  const bands = [...decay.bands].sort(
    (a, b) => (a[key] ?? Number.POSITIVE_INFINITY) - (b[key] ?? Number.POSITIVE_INFINITY),
  );
  for (const band of bands) {
    const max = band[key];
    if (max != null && value <= max) return band.factor;
  }
  return decay.beyondMaxFactor;
}

export function geodesicFactor(
  distanceMiles: number | null,
  config: CompetitiveScoreConfig,
): GeoFactorResult {
  if (distanceMiles == null || !Number.isFinite(distanceMiles)) {
    return {
      factor: null,
      distanceMiles: null,
      driveTimeMinutes: null,
      distanceMode: "geodesic_miles",
      distanceLabel: "Straight-line distance unavailable",
      driveTimeLabel: "N/A — no routing API",
      methodology:
        "Unknown coordinates do not receive an artificial geographic factor.",
    };
  }

  return {
    factor: factorFromBands(distanceMiles, config.geodesicDecay, "maxMiles"),
    distanceMiles,
    driveTimeMinutes: null,
    distanceMode: "geodesic_miles",
    distanceLabel: `${distanceMiles.toFixed(2)} straight-line miles`,
    driveTimeLabel: "N/A — no routing API",
    methodology:
      "Geodesic fallback is used because no routing provider is configured. Straight-line miles are not drive time.",
  };
}

export function routingFactor(
  driveTimeMinutes: number | null,
  distanceMiles: number | null,
  config: CompetitiveScoreConfig,
): GeoFactorResult {
  if (driveTimeMinutes == null || !Number.isFinite(driveTimeMinutes)) {
    return geodesicFactor(distanceMiles, config);
  }
  return {
    factor: factorFromBands(driveTimeMinutes, config.routingDecay, "maxMinutes"),
    distanceMiles,
    driveTimeMinutes,
    distanceMode: "drive_time_minutes",
    distanceLabel:
      distanceMiles == null
        ? "Straight-line distance unavailable"
        : `${distanceMiles.toFixed(2)} straight-line miles`,
    driveTimeLabel: `${driveTimeMinutes.toFixed(0)} estimated drive minutes`,
    methodology: "Drive-time bands from a configured routing provider.",
  };
}

export function ctsBands(min: number, max: number): string[] {
  return CTS_BANDS.filter((band) => min < band.max && max >= band.min).map(
    (band) => band.label,
  );
}

export function computeCts(
  css: CssResult,
  geo: GeoFactorResult,
): CtsResult {
  if (geo.factor == null) {
    return {
      cts: null,
      ctsMin: null,
      ctsMax: null,
      bands: [],
      geo,
    };
  }

  const ctsMin = css.cssMin * geo.factor;
  const ctsMax = css.cssMax * geo.factor;
  return {
    cts: css.css == null ? null : css.css * geo.factor,
    ctsMin,
    ctsMax,
    bands: ctsBands(ctsMin, ctsMax),
    geo,
  };
}
