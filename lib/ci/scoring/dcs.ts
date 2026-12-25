import type {
  CompetitiveScoreConfig,
  DcsField,
  DcsResult,
  EvidenceStatus,
} from "@/lib/ci/scoring/types";

export function evidenceQuality(status: EvidenceStatus): number {
  switch (status) {
    case "reported":
    case "confirmed":
      return 1;
    case "derived":
      return 0.85;
    case "inferred":
      return 0.5;
    case "historical":
      return 0.25;
    case "conflicting":
    case "unknown":
    default:
      return 0;
  }
}

function isExpired(field: DcsField, asOfDate: string): boolean {
  if (field.expiresAt && field.expiresAt < asOfDate) return true;
  if (!field.observedAt) return false;
  const observed = field.observedAt.slice(0, 10);
  const asOf = new Date(`${asOfDate}T00:00:00Z`).getTime();
  const seen = new Date(`${observed}T00:00:00Z`).getTime();
  if (!Number.isFinite(asOf) || !Number.isFinite(seen)) return false;
  const ageDays = (asOf - seen) / 86_400_000;
  if (field.block === "prices" && ageDays > 90) return true;
  if (field.block === "programs" && ageDays > 90) return true;
  if (field.block === "locationAccess" && ageDays > 365) return true;
  if (field.block === "reputation" && ageDays > 30) return true;
  if (field.block === "capacity" && ageDays > 90) return true;
  return false;
}

export function computeDcs(
  fields: DcsField[],
  config: CompetitiveScoreConfig,
  asOfDate: string,
  coveragePct: number | null,
): DcsResult {
  const blocks = Object.keys(config.dcsBlockWeights) as Array<
    keyof typeof config.dcsBlockWeights
  >;
  let weighted = 0;
  let weightTotal = 0;

  for (const block of blocks) {
    const blockFields = fields.filter((field) => field.block === block);
    const weight = config.dcsBlockWeights[block];
    weightTotal += weight;
    if (blockFields.length === 0) {
      continue;
    }
    const qualities = blockFields.map((field) => {
      if (field.status === "conflicting") return 0;
      const quality = evidenceQuality(field.status);
      return isExpired(field, asOfDate) ? Math.min(quality, 0.25) : quality;
    });
    const average =
      qualities.reduce((sum, value) => sum + value, 0) / qualities.length;
    weighted += weight * average;
  }

  const dcs = weightTotal === 0 ? 0 : (weighted / weightTotal) * 100;
  const reasons: string[] = [];
  if (dcs < config.dcsThresholds.minDcsScore) {
    reasons.push(
      `DCS ${dcs.toFixed(1)} is below the ${config.dcsThresholds.minDcsScore} publication gate.`,
    );
  }
  if (coveragePct == null) {
    reasons.push("Market offer coverage is unknown.");
  } else if (coveragePct < config.dcsThresholds.minVerifiedCoveragePct) {
    reasons.push(
      `Verified coverage ${coveragePct.toFixed(1)}% is below ${config.dcsThresholds.minVerifiedCoveragePct}%.`,
    );
  }

  return {
    dcs,
    provisional: reasons.length > 0,
    reasons,
    coveragePct,
  };
}
