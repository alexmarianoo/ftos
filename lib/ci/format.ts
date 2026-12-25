import { formatNumber } from "@/lib/format";

export function formatScore(
  value: number | null | undefined,
  min?: number | null,
  max?: number | null,
): string {
  if (value != null) return formatNumber(value, 1);
  if (min != null && max != null) {
    return `[${formatNumber(min, 1)}, ${formatNumber(max, 1)}]`;
  }
  return "—";
}

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}
