"use client";

import { useMemo, useState } from "react";
import { Button, Field, Input } from "@/components/ui";
import { formatDateTime, formatNumber, formatPercent } from "@/lib/format";
import {
  defaultScoreForm,
  formToSettings,
  normalizeWeights,
  validateScoreForm,
  weightTotal,
  type ScoreSettingsForm,
} from "@/lib/score-settings";
import { hasApprovedAccess, NOT_APPROVED_MESSAGE } from "@/lib/approved-access";
import { createClient } from "@/lib/supabase/client";

export function ScoreSetupForm({
  initial,
  updatedAt,
}: {
  initial: ScoreSettingsForm;
  updatedAt: string;
}) {
  const [form, setForm] = useState(initial);
  const [savedAt, setSavedAt] = useState(updatedAt);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const total = useMemo(() => weightTotal(form), [form]);
  const weightsValid = Math.abs(total - 100) < 0.1;
  const capValid = form.populationCap > form.minPopulation;
  const zeroCourtValid =
    form.zeroCourtUnderservedScore >= 0 && form.zeroCourtUnderservedScore <= 100;

  function update<K extends keyof ScoreSettingsForm>(
    key: K,
    value: ScoreSettingsForm[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function saveAndRecalculate() {
    setError(null);
    setMessage(null);

    const validationError = validateScoreForm(form);
    if (validationError) {
      setError(validationError);
      return;
    }

    setPending(true);
    try {
      const supabase = createClient();
      const { data: claimsData, error: claimsError } =
        await supabase.auth.getClaims();
      if (claimsError || !claimsData?.claims) {
        setError("Your session expired. Sign in again.");
        return;
      }
      if (!(await hasApprovedAccess(supabase))) {
        setError(NOT_APPROVED_MESSAGE);
        return;
      }

      const settings = formToSettings(form);
      const { error: updateError } = await supabase
        .from("score_settings")
        .update({
          income_weight: settings.income_weight,
          underserved_weight: settings.underserved_weight,
          population_weight: settings.population_weight,
          land_listings_weight: settings.land_listings_weight,
          per_capita_share: settings.per_capita_share,
          min_population: settings.min_population,
          population_cap: settings.population_cap,
          zero_court_underserved_score: settings.zero_court_underserved_score,
          include_osm_courts: settings.include_osm_courts,
          updated_at: settings.updated_at,
        })
        .eq("id", 1);

      if (updateError) {
        setError(updateError.message);
        return;
      }

      const { data, error: rpcError } = await supabase.rpc(
        "recalculate_market_scores",
      );
      if (rpcError) {
        setError(rpcError.message);
        return;
      }

      const payload =
        data && typeof data === "object" && !Array.isArray(data) ? data : {};
      const eligibleCities =
        typeof payload.eligible_cities === "number" ? payload.eligible_cities : 0;
      const computedAt =
        typeof payload.computed_at === "string"
          ? payload.computed_at
          : settings.updated_at;

      setSavedAt(computedAt);
      setMessage(
        `Scores recalculated for ${formatNumber(eligibleCities)} eligible cities at ${formatDateTime(computedAt)}.`,
      );
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not save score settings.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="rounded-[var(--radius-card)] border border-border bg-card p-5">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Component weights
            </h2>
            <p className="text-sm text-muted-foreground">
              These four weights must add up to 100%.
            </p>
          </div>
          <div
            className={`rounded-full px-3 py-1 text-sm font-medium ${
              weightsValid
                ? "bg-success-bg text-success-fg"
                : "bg-warning-bg text-warning-fg"
            }`}
          >
            Total: {formatPercent(total, 2)}
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <PercentField
            label="Income weight"
            value={form.incomeWeight}
            onChange={(value) => update("incomeWeight", value)}
          />
          <PercentField
            label="Underserved / people per court weight"
            value={form.underservedWeight}
            onChange={(value) => update("underservedWeight", value)}
          />
          <PercentField
            label="Population weight"
            value={form.populationWeight}
            onChange={(value) => update("populationWeight", value)}
          />
          <PercentField
            label="Active land listings weight"
            value={form.landListingsWeight}
            onChange={(value) => update("landListingsWeight", value)}
          />
        </div>
        <div className="mt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setForm((current) => normalizeWeights(current))}
          >
            Normalize to 100%
          </Button>
        </div>
      </section>

      <section className="rounded-[var(--radius-card)] border border-border bg-card p-5">
        <h2 className="text-base font-semibold text-foreground">
          Income mix
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Median household income share is the remainder after per capita income.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <PercentField
            label="Per capita income"
            value={form.perCapitaShare}
            onChange={(value) => update("perCapitaShare", value)}
          />
          <Field label="Median household income">
            <Input
              value={formatPercent(100 - form.perCapitaShare, 2)}
              readOnly
            />
          </Field>
        </div>
      </section>

      <section className="rounded-[var(--radius-card)] border border-border bg-card p-5">
        <h2 className="text-base font-semibold text-foreground">
          Court supply / underserved
        </h2>
            <label className="mt-4 flex items-start gap-3 rounded-[var(--radius-card)] border border-border bg-muted p-4">
          <input
            type="checkbox"
            className="mt-1"
            checked={form.includeOsmCourts}
            onChange={(event) => update("includeOsmCourts", event.target.checked)}
          />
          <span>
            <span className="block text-sm font-medium text-foreground">
              Include OpenStreetMap (OSM) courts in score calculation
            </span>
            <span className="mt-1 block text-sm text-muted-foreground">
              When this is off, court supply (total courts, people per court,
              and the Underserved score) uses USTA courts only. When it is on,
              the score uses deduplicated USTA + OSM courts.
            </span>
          </span>
        </label>
      </section>

      <section className="rounded-[var(--radius-card)] border border-border bg-card p-5">
        <h2 className="text-base font-semibold text-foreground">
          Eligibility and scaling
        </h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <Field label="Minimum population">
            <Input
              type="number"
              min={0}
              value={form.minPopulation}
              onChange={(event) =>
                update("minPopulation", Number(event.target.value))
              }
            />
          </Field>
          <Field label="Population saturation cap">
            <Input
              type="number"
              min={1}
              value={form.populationCap}
              onChange={(event) =>
                update("populationCap", Number(event.target.value))
              }
            />
          </Field>
          <Field label="Zero-court underserved score">
            <Input
              type="number"
              min={0}
              max={100}
              step="0.01"
              value={form.zeroCourtUnderservedScore}
              onChange={(event) =>
                update("zeroCourtUnderservedScore", Number(event.target.value))
              }
            />
          </Field>
        </div>
        {!capValid ? (
          <p className="mt-3 text-sm text-error-fg">
            Population saturation cap must be greater than minimum population.
          </p>
        ) : null}
      </section>

      <section className="rounded-[var(--radius-card)] border border-border bg-card p-5">
        <h2 className="text-base font-semibold text-foreground">
          How the score works
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-foreground">
          <li>
            Cities below the minimum population, or missing per capita income,
            are ineligible and receive no opportunity score.
          </li>
          <li>
            Income score blends per capita and median household income
            percentiles using the income mix above.
          </li>
          <li>
            Underserved score ranks people per court using{" "}
            {form.includeOsmCourts
              ? "USTA + OSM (deduplicated within 150m)"
              : "USTA only"}
            . Cities with zero courts receive the zero-court underserved score.
          </li>
          <li>
            Population score scales logarithmically from the minimum population
            to the saturation cap.
          </li>
          <li>
            Land listings score rises with active listings, relative to the
            city with the most active listings.
          </li>
          <li>
            Opportunity score = income × {formatPercent(form.incomeWeight, 2)} +
            underserved × {formatPercent(form.underservedWeight, 2)} + population
            × {formatPercent(form.populationWeight, 2)} + land listings ×{" "}
            {formatPercent(form.landListingsWeight, 2)}.
          </li>
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">
          Last saved {formatDateTime(savedAt)}. Defaults are income{" "}
          {formatPercent(45)}, underserved {formatPercent(30)}, population{" "}
          {formatPercent(25)}, land listings {formatPercent(0)}, per capita
          income {formatPercent(60)}, minimum population {formatNumber(5000)},
          cap {formatNumber(200000)}, zero-court score {formatNumber(100)}, and
          OSM courts included.
        </p>
      </section>

      {error ? (
        <p className="text-sm text-error-fg" role="alert">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="text-sm text-success-fg" role="status" aria-live="polite">
          {message}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={pending || !weightsValid || !capValid || !zeroCourtValid}
          onClick={() => {
            void saveAndRecalculate();
          }}
        >
          {pending ? "Saving…" : "Save & Recalculate Scores"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={pending}
          onClick={() => {
            setForm(defaultScoreForm());
            setError(null);
            setMessage(null);
          }}
        >
          Reset to Defaults
        </Button>
      </div>
    </div>
  );
}

function PercentField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <Field label={`${label} (%)`}>
      <Input
        type="number"
        min={0}
        max={100}
        step="0.01"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </Field>
  );
}
