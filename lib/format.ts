export function formatUsd(value: number | string | null | undefined): string {
  if (value == null || value === "") return "—";
  const amount = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(amount)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatUsdPrecise(
  value: number | string | null | undefined,
): string {
  if (value == null || value === "") return "—";
  const amount = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(amount)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatNumber(
  value: number | string | null | undefined,
  digits = 0,
): string {
  if (value == null || value === "") return "—";
  const amount = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(amount)) return "—";
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(amount);
}

export function formatAcres(value: number | string | null | undefined): string {
  if (value == null || value === "") return "—";
  return `${formatNumber(value, 2)} acres`;
}

export function formatSqft(value: number | string | null | undefined): string {
  if (value == null || value === "") return "—";
  return `${formatNumber(value, 0)} sq ft`;
}

export function formatUsdMonthly(
  value: number | string | null | undefined,
): string {
  const formatted = formatUsd(value);
  return formatted === "—" ? formatted : `${formatted}/mo`;
}

export function formatPercent(
  value: number | string | null | undefined,
  digits = 0,
): string {
  if (value == null || value === "") return "—";
  const amount = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(amount)) return "—";
  return `${formatNumber(amount, digits)}%`;
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

export function toNumber(value: number | string | null | undefined): number | null {
  if (value == null || value === "") return null;
  const amount = typeof value === "string" ? Number(value) : value;
  return Number.isNaN(amount) ? null : amount;
}

export function geographyPoint(lat: number, lng: number): string {
  return `SRID=4326;POINT(${lng} ${lat})`;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function safeHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol === "http:" || url.protocol === "https:") {
      return url.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function safeInternalPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/";
  }
  return value;
}
