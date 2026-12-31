export function PageSkeleton({ label }: { label: string }) {
  return (
    <div className="space-y-4" role="status" aria-live="polite" aria-label={label}>
      <div className="h-16 animate-pulse rounded-[var(--radius-card)] border border-border bg-card" />
      <div className="h-10 animate-pulse rounded-[var(--radius-control)] border border-border bg-muted" />
      <div className="h-64 animate-pulse rounded-[var(--radius-card)] border border-border bg-card" />
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}
