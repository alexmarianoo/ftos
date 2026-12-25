import type { BcsInputs, NullableScore } from "@/lib/ci/scoring/types";

const BCS_WEIGHTS = {
  audience: 30,
  budget: 25,
  time: 20,
  comparableCost: 15,
  reputation: 10,
} as const;

export function computeBcs(inputs: BcsInputs): {
  intrinsic: NullableScore;
  min: number;
  max: number;
  missing: string[];
} {
  const entries = Object.entries(BCS_WEIGHTS) as Array<
    [keyof typeof BCS_WEIGHTS, number]
  >;
  let min = 0;
  let max = 0;
  const missing: string[] = [];
  for (const [key, weight] of entries) {
    const value = inputs[key];
    if (value == null) {
      missing.push(key);
      max += weight;
    } else {
      min += (weight * value) / 5;
      max += (weight * value) / 5;
    }
  }
  return {
    intrinsic: missing.length === 0 ? min : null,
    min,
    max,
    missing,
  };
}

export function localBcs(
  intrinsic: NullableScore,
  geoFactor: number | null,
): NullableScore {
  if (intrinsic == null || geoFactor == null) return null;
  return intrinsic * geoFactor;
}
