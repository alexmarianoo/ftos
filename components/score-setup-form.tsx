"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveAndRecalculateScores } from "@/app/actions";
import { Button, Field, Input } from "@/components/ui";
import { formatDateTime, formatNumber, formatPercent } from "@/lib/format";
import {
  defaultScoreForm,
  normalizeWeights,
  weightTotal,
  type ScoreSettingsForm,
} from "@/lib/score-settings";

export function ScoreSetupForm({
  initial,
  updatedAt,
}: {
  initial: ScoreSettingsForm;
  updatedAt: string;
}) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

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

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-[var(--line)] bg-white p-5">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[var(--ink)]">
              Component weights
            </h2>
            <p className="text-sm text-[var(--muted)]">
              These four weights must add up to 100%.
            </p>
          </div>
          <div
            className={`rounded-full px-3 py-1 text-sm font-medium ${
              weightsValid
                ? "bg-emerald-50 text-emerald-800"
                : "bg-amber-50 text-amber-800"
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

      <section className="rounded-2xl border border-[var(--line)] bg-white p-5">
        <h2 className="text-base font-semibold text-[var(--ink)]">
          Income mix
        </h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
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

      <section className="rounded-2xl border border-[var(--line)] bg-white p-5">
        <h2 className="text-base font-semibold text-[var(--ink)]">
          Court supply / underserved
        </h2>
        <label className="mt-4 flex items-start gap-3 rounded-xl border border-[var(--line)] bg-[var(--panel)] p-4">
          <input
            type="checkbox"
            className="mt-1"
            checked={form.includeOsmCourts}
            onChange={(event) => update("includeOsmCourts", event.target.checked)}
          />
          <span>
            <span className="block text-sm font-medium text-[var(--ink)]">
              Include OpenStreetMap (OSM) courts in score calculation
            </span>
            <span className="mt-1 block text-sm text-[var(--muted)]">
              When this is off, court supply (`total_courts`, `people_per_court`,
              and the Underserved score) uses USTA courts only. When it is on,
              the score uses deduplicated USTA + OSM courts.
            </span>
          </span>
        </label>
      </section>

      <section className="rounded-2xl border border-[var(--line)] bg-white p-5">
        <h2 className="text-base font-semibold text-[var(--ink)]">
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
          <p className="mt-3 text-sm text-red-700">
            Population saturation cap must be greater than minimum population.
          </p>
        ) : null}
      </section>

      <section className="rounded-2xl border border-[var(--line)] bg-white p-5">
        <h2 className="text-base font-semibold text-[var(--ink)]">
          How the score works
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-[var(--ink)]">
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
        <p className="mt-3 text-xs text-[var(--muted)]">
          Last saved {formatDateTime(updatedAt)}. Defaults are income{" "}
          {formatPercent(45)}, underserved {formatPercent(30)}, population{" "}
          {formatPercent(25)}, land listings {formatPercent(0)}, per capita
          income {formatPercent(60)}, minimum population {formatNumber(5000)},
          cap {formatNumber(200000)}, zero-court score {formatNumber(100)}, and
          OSM courts included.
        </p>
      </section>

      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      {message ? (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          {message}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={pending || !weightsValid || !capValid || !zeroCourtValid}
          onClick={() => {
            setError(null);
            setMessage(null);
            startTransition(async () => {
              const result = await saveAndRecalculateScores(form);
              if (result.error) {
                setError(result.error);
                return;
              }
              setMessage(
                `Scores recalculated for ${formatNumber(result.eligibleCities)} eligible cities at ${formatDateTime(result.computedAt)}.`,
              );
              router.refresh();
            });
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
