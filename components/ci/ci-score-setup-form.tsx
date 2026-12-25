"use client";

import { useMemo, useState, useTransition } from "react";
import { Badge, Button, Field, Input } from "@/components/ui";
import { scoreSnapshotCompetitors } from "@/lib/ci/analyze";
import {
  publishCompetitiveModel,
  restoreCompetitiveModel,
  saveCompetitiveDraft,
} from "@/lib/ci/actions";
import { formatScore } from "@/lib/ci/format";
import {
  parseScoreModelConfig,
  validateCompetitiveConfig,
} from "@/lib/ci/scoring/config";
import type { CompetitiveScoreConfig } from "@/lib/ci/scoring/types";
import type { CiScoreModel, CiSnapshot } from "@/lib/ci/types";
import { formatNumber } from "@/lib/format";

export function CiScoreSetupForm({
  models,
  snapshot,
}: {
  models: CiScoreModel[];
  snapshot: CiSnapshot;
}) {
  const active = models.find((model) => model.is_active) ?? models[0] ?? null;
  const [selectedId, setSelectedId] = useState(active?.id ?? "");
  const selected = models.find((model) => model.id === selectedId) ?? active;
  const [config, setConfig] = useState<CompetitiveScoreConfig>(
    parseScoreModelConfig(selected?.config ?? null),
  );
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const validation = validateCompetitiveConfig(config);
  const preview = useMemo(() => {
    const scored = scoreSnapshotCompetitors({ ...snapshot, scoreModels: models });
    return scored.slice(0, 8).map((item) => ({
      name: item.competitor.name,
      css: item.scoredFacilities[0]?.score.css,
    }));
  }, [models, snapshot]);

  function updateWeight(key: keyof CompetitiveScoreConfig["cssWeights"], value: number) {
    setConfig((current) => ({
      ...current,
      cssWeights: { ...current.cssWeights, [key]: value },
    }));
  }

  return (
    <div className="max-w-4xl space-y-5">
      <section className="rounded-[var(--radius-card)] border border-border bg-card p-5">
        <h2 className="text-base font-semibold">Competitive Score</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          These settings apply only to Competitive Intelligence. Market Score, score_settings, and city rankings stay unchanged.
        </p>
        <div className="mt-4">
          <Field label="Model version">
            <select
              className="h-10 w-full rounded-[var(--radius-control)] border border-input bg-input-background px-3 text-sm"
              value={selectedId}
              onChange={(event) => {
                const next = models.find((model) => model.id === event.target.value);
                setSelectedId(event.target.value);
                if (next) setConfig(parseScoreModelConfig(next.config));
              }}
            >
              {models.map((model) => (
                <option key={model.id} value={model.id}>
                  v{model.version} · {model.name} {model.is_active ? "(active)" : ""}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </section>

      <section className="rounded-[var(--radius-card)] border border-border bg-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold">CSS dimension weights</h3>
          <Badge tone={validation ? "warning" : "success"}>
            Total: {formatNumber(config.cssWeights.O + config.cssWeights.P + config.cssWeights.K + config.cssWeights.A + config.cssWeights.R, 0)}%
          </Badge>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {(
            [
              ["O", "Audience & Value Proposition"],
              ["P", "Price Competitiveness"],
              ["K", "Teaching Capacity"],
              ["A", "Access & Enrollment"],
              ["R", "Reputation & Commercial Strength"],
            ] as const
          ).map(([key, label]) => (
            <Field key={key} label={label}>
              <Input
                type="number"
                value={config.cssWeights[key]}
                onChange={(event) => updateWeight(key, Number(event.target.value))}
              />
            </Field>
          ))}
        </div>
      </section>

      <section className="rounded-[var(--radius-card)] border border-border bg-card p-5">
        <h3 className="text-sm font-semibold">Fast Tennis pricing assumptions</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Tennis for Everyone baseline. 80% occupancy is an operational maturity hypothesis, not proven demand.
        </p>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <Field label="M1 monthly USD">
            <Input
              type="number"
              value={config.fastTennis.m1MonthlyUsd}
              onChange={(event) =>
                setConfig((current) => ({
                  ...current,
                  fastTennis: { ...current.fastTennis, m1MonthlyUsd: Number(event.target.value) },
                }))
              }
            />
          </Field>
          <Field label="M2 monthly USD">
            <Input
              type="number"
              value={config.fastTennis.m2MonthlyUsd}
              onChange={(event) =>
                setConfig((current) => ({
                  ...current,
                  fastTennis: { ...current.fastTennis, m2MonthlyUsd: Number(event.target.value) },
                }))
              }
            />
          </Field>
          <Field label="M1 mix">
            <Input
              type="number"
              step="0.01"
              value={config.fastTennis.mixM1}
              onChange={(event) =>
                setConfig((current) => ({
                  ...current,
                  fastTennis: { ...current.fastTennis, mixM1: Number(event.target.value) },
                }))
              }
            />
          </Field>
          <Field label="M2 mix">
            <Input
              type="number"
              step="0.01"
              value={config.fastTennis.mixM2}
              onChange={(event) =>
                setConfig((current) => ({
                  ...current,
                  fastTennis: { ...current.fastTennis, mixM2: Number(event.target.value) },
                }))
              }
            />
          </Field>
        </div>
      </section>

      <section className="rounded-[var(--radius-card)] border border-border bg-card p-5">
        <h3 className="text-sm font-semibold">Geography, capacity, and DCS</h3>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <Field label="Default radius (miles)">
            <Input
              type="number"
              value={config.defaultRadiusMiles}
              onChange={(event) =>
                setConfig((current) => ({
                  ...current,
                  defaultRadiusMiles: Number(event.target.value),
                }))
              }
            />
          </Field>
          <Field label="Minimum DCS">
            <Input
              type="number"
              value={config.dcsThresholds.minDcsScore}
              onChange={(event) =>
                setConfig((current) => ({
                  ...current,
                  dcsThresholds: {
                    ...current.dcsThresholds,
                    minDcsScore: Number(event.target.value),
                  },
                }))
              }
            />
          </Field>
          <Field label="Minimum verified coverage %">
            <Input
              type="number"
              value={config.dcsThresholds.minVerifiedCoveragePct}
              onChange={(event) =>
                setConfig((current) => ({
                  ...current,
                  dcsThresholds: {
                    ...current.dcsThresholds,
                    minVerifiedCoveragePct: Number(event.target.value),
                  },
                }))
              }
            />
          </Field>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Drive time stays unavailable until a routing provider is configured. Straight-line geodesic bands remain labeled as such.
        </p>
      </section>

      <section className="rounded-[var(--radius-card)] border border-border bg-card p-5">
        <h3 className="text-sm font-semibold">Preview on live competitors</h3>
        <ul className="mt-3 space-y-1 text-sm">
          {preview.map((item) => (
            <li key={item.name} className="flex justify-between gap-3">
              <span>{item.name}</span>
              <span className="tabular-nums">
                {item.css ? formatScore(item.css.css, item.css.cssMin, item.css.cssMax) : "—"}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {validation ? <p className="text-sm text-error-fg">{validation}</p> : null}
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={pending || Boolean(validation)}
          onClick={() =>
            startTransition(async () => {
              const result = await saveCompetitiveDraft(config);
              setMessage(result.error ?? `Draft v${result.version} saved.`);
            })
          }
        >
          Save draft version
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={pending || !selected || Boolean(validation)}
          onClick={() =>
            startTransition(async () => {
              if (!selected) return;
              const result = await publishCompetitiveModel(selected.id);
              setMessage(result.error ?? "Published competitive model.");
            })
          }
        >
          Publish selected version
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={pending || !selected}
          onClick={() =>
            startTransition(async () => {
              if (!selected) return;
              const result = await restoreCompetitiveModel(selected.id);
              setMessage(result.error ?? "Restored selected version.");
            })
          }
        >
          Restore selected version
        </Button>
      </div>
    </div>
  );
}
