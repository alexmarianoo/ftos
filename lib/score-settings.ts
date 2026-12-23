import type { ScoreSettings } from "@/lib/types";

export const DEFAULT_SCORE_SETTINGS = {
  income_weight: 0.45,
  underserved_weight: 0.3,
  population_weight: 0.25,
  land_listings_weight: 0,
  per_capita_share: 0.6,
  min_population: 5000,
  population_cap: 200000,
  zero_court_underserved_score: 100,
  include_osm_courts: true,
  include_school_courts: true,
} as const;

export type ScoreSettingsForm = {
  incomeWeight: number;
  underservedWeight: number;
  populationWeight: number;
  landListingsWeight: number;
  perCapitaShare: number;
  minPopulation: number;
  populationCap: number;
  zeroCourtUnderservedScore: number;
  includeOsmCourts: boolean;
};

function toNumber(value: number | string | null | undefined, fallback: number) {
  const amount = typeof value === "string" ? Number(value) : value;
  return amount == null || Number.isNaN(amount) ? fallback : amount;
}

export function settingsToForm(settings: ScoreSettings): ScoreSettingsForm {
  return {
    incomeWeight: roundPercent(toNumber(settings.income_weight, 0.45) * 100),
    underservedWeight: roundPercent(
      toNumber(settings.underserved_weight, 0.3) * 100,
    ),
    populationWeight: roundPercent(
      toNumber(settings.population_weight, 0.25) * 100,
    ),
    landListingsWeight: roundPercent(
      toNumber(settings.land_listings_weight, 0) * 100,
    ),
    perCapitaShare: roundPercent(toNumber(settings.per_capita_share, 0.6) * 100),
    minPopulation: toNumber(settings.min_population, 5000),
    populationCap: toNumber(settings.population_cap, 200000),
    zeroCourtUnderservedScore: toNumber(
      settings.zero_court_underserved_score,
      100,
    ),
    includeOsmCourts: settings.include_osm_courts ?? true,
  };
}

export function defaultScoreForm(): ScoreSettingsForm {
  return settingsToForm({
    id: 1,
    updated_at: new Date().toISOString(),
    ...DEFAULT_SCORE_SETTINGS,
  });
}

export function formToSettings(form: ScoreSettingsForm) {
  return {
    income_weight: roundWeight(form.incomeWeight / 100),
    underserved_weight: roundWeight(form.underservedWeight / 100),
    population_weight: roundWeight(form.populationWeight / 100),
    land_listings_weight: roundWeight(form.landListingsWeight / 100),
    per_capita_share: roundWeight(form.perCapitaShare / 100),
    min_population: Math.round(form.minPopulation),
    population_cap: Math.round(form.populationCap),
    zero_court_underserved_score: roundPercent(form.zeroCourtUnderservedScore),
    include_osm_courts: form.includeOsmCourts,
    updated_at: new Date().toISOString(),
  };
}

export function validateScoreForm(form: ScoreSettingsForm): string | null {
  if (Math.abs(weightTotal(form) - 100) >= 0.1) {
    return "Component weights must add up to 100%.";
  }
  if (form.perCapitaShare < 0 || form.perCapitaShare > 100) {
    return "Per capita income share must be between 0% and 100%.";
  }
  if (form.minPopulation < 0) {
    return "Minimum population cannot be negative.";
  }
  if (form.populationCap <= form.minPopulation) {
    return "Population saturation cap must be greater than minimum population.";
  }
  if (
    form.zeroCourtUnderservedScore < 0 ||
    form.zeroCourtUnderservedScore > 100
  ) {
    return "Zero-court underserved score must be between 0 and 100.";
  }
  return null;
}

export function weightTotal(form: ScoreSettingsForm) {
  return (
    form.incomeWeight +
    form.underservedWeight +
    form.populationWeight +
    form.landListingsWeight
  );
}

export function normalizeWeights(form: ScoreSettingsForm): ScoreSettingsForm {
  const total = weightTotal(form);
  if (total <= 0) {
    return { ...form, ...pickWeights(defaultScoreForm()) };
  }
  const scale = 100 / total;
  const next = {
    ...form,
    incomeWeight: roundPercent(form.incomeWeight * scale),
    underservedWeight: roundPercent(form.underservedWeight * scale),
    populationWeight: roundPercent(form.populationWeight * scale),
    landListingsWeight: roundPercent(form.landListingsWeight * scale),
  };
  const drift = roundPercent(100 - weightTotal(next));
  next.incomeWeight = roundPercent(next.incomeWeight + drift);
  return next;
}

function pickWeights(form: ScoreSettingsForm) {
  return {
    incomeWeight: form.incomeWeight,
    underservedWeight: form.underservedWeight,
    populationWeight: form.populationWeight,
    landListingsWeight: form.landListingsWeight,
  };
}

function roundPercent(value: number) {
  return Math.round(value * 100) / 100;
}

function roundWeight(value: number) {
  return Math.round(value * 10000) / 10000;
}
