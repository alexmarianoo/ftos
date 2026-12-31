import { formatNumber } from "@/lib/format";

export function TotalsCards({
  facilities,
  courts,
  peoplePerCourt,
  peopleDigits = 1,
  peopleHint,
}: {
  facilities: number;
  courts: number;
  peoplePerCourt: number | null;
  peopleDigits?: number;
  peopleHint?: string;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-[var(--radius-card)] border border-border bg-card px-4 py-3">
        <p className="text-xs font-medium text-muted-foreground">Facilities</p>
        <p className="mt-1 text-[1.75rem] font-semibold leading-9 tracking-[-0.02em] tabular-nums">
          {formatNumber(facilities)}
        </p>
      </div>
      <div className="rounded-[var(--radius-card)] border border-border bg-card px-4 py-3">
        <p className="text-xs font-medium text-muted-foreground">Courts</p>
        <p className="mt-1 text-[1.75rem] font-semibold leading-9 tracking-[-0.02em] tabular-nums">
          {formatNumber(courts)}
        </p>
      </div>
      <div
        className="rounded-[var(--radius-card)] border border-border bg-card px-4 py-3"
        title={peopleHint}
      >
        <p className="text-xs font-medium text-muted-foreground">People per Court</p>
        <p className="mt-1 text-[1.75rem] font-semibold leading-9 tracking-[-0.02em] tabular-nums">
          {peoplePerCourt == null ? "—" : formatNumber(peoplePerCourt, peopleDigits)}
        </p>
        {peopleHint ? <p className="sr-only">{peopleHint}</p> : null}
      </div>
    </div>
  );
}
