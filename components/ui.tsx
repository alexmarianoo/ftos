import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TableHTMLAttributes,
  TextareaHTMLAttributes,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from "react";

const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-[1.75rem] font-semibold leading-9 tracking-[-0.02em] text-foreground">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 max-w-3xl text-sm leading-5 text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  hint,
}: {
  title: string;
  description: string;
  hint: string;
}) {
  return (
    <div className="rounded-[var(--radius-card)] border border-border bg-card px-6 py-12 text-center">
      <h2 className="text-base font-semibold leading-6 text-card-foreground">{title}</h2>
      <p className="mx-auto mt-2 max-w-xl text-sm leading-5 text-muted-foreground">
        {description}
      </p>
      <p className="mx-auto mt-4 max-w-2xl text-left text-sm leading-5 text-muted-foreground">
        {hint}
      </p>
    </div>
  );
}

export function Card({
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-[var(--radius-card)] border border-border bg-card text-card-foreground ${className}`}
      {...props}
    />
  );
}

export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "destructive" | "link";
}) {
  const styles = {
    primary:
      "bg-primary text-primary-foreground hover:bg-primary-hover disabled:opacity-60",
    secondary:
      "bg-secondary text-secondary-foreground hover:bg-accent disabled:opacity-60",
    outline:
      "border border-input bg-transparent text-foreground hover:bg-accent disabled:opacity-60",
    ghost: "text-foreground hover:bg-accent disabled:opacity-60",
    destructive:
      "bg-destructive text-destructive-foreground hover:opacity-90 disabled:opacity-60",
    link: "h-auto px-0 text-link underline-offset-4 hover:underline",
  }[variant];

  return (
    <button
      className={`inline-flex h-9 items-center justify-center gap-2 rounded-[var(--radius-control)] px-3.5 text-[0.8125rem] font-medium leading-[1.125rem] transition-colors duration-150 disabled:pointer-events-none ${focusRing} ${styles} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

const controlClass = `h-10 w-full rounded-[var(--radius-control)] border border-input bg-input-background px-3 text-base text-foreground outline-none placeholder:text-muted-foreground disabled:opacity-60 md:text-sm ${focusRing}`;

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${controlClass} ${props.className ?? ""}`} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${controlClass} ${props.className ?? ""}`} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`min-h-20 w-full rounded-[var(--radius-control)] border border-input bg-input-background px-3 py-2 text-base text-foreground outline-none placeholder:text-muted-foreground disabled:opacity-60 md:text-sm ${focusRing} ${props.className ?? ""}`}
    />
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-[0.8125rem] font-medium leading-[1.125rem] text-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}

export type BadgeTone = "success" | "warning" | "error" | "info" | "neutral";

const badgeTones: Record<BadgeTone, string> = {
  success: "bg-success-bg text-success-fg",
  warning: "bg-warning-bg text-warning-fg",
  error: "bg-error-bg text-error-fg",
  info: "bg-info-bg text-info-fg",
  neutral: "bg-neutral-bg text-neutral-fg",
};

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: BadgeTone;
  color?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-[var(--radius-badge)] px-2 py-0.5 text-xs font-medium leading-4 ${badgeTones[tone]}`}
    >
      {children}
    </span>
  );
}

export function Table({
  className = "",
  bare = false,
  ...props
}: TableHTMLAttributes<HTMLTableElement> & { bare?: boolean }) {
  const table = (
    <table className={`min-w-full text-left text-sm ${className}`} {...props} />
  );
  if (bare) return table;
  return (
    <div className="overflow-x-auto rounded-[var(--radius-card)] border border-border bg-card">
      {table}
    </div>
  );
}

export function THead(props: HTMLAttributes<HTMLTableSectionElement>) {
  return <thead className="text-xs font-medium text-muted-foreground" {...props} />;
}

export function Th({
  className = "",
  numeric = false,
  ...props
}: ThHTMLAttributes<HTMLTableCellElement> & { numeric?: boolean }) {
  return (
    <th
      className={`px-4 py-3 font-medium ${numeric ? "text-right tabular-nums" : ""} ${className}`}
      {...props}
    />
  );
}

export function Td({
  className = "",
  numeric = false,
  ...props
}: TdHTMLAttributes<HTMLTableCellElement> & { numeric?: boolean }) {
  return (
    <td
      className={`px-4 py-3 align-top ${numeric ? "text-right tabular-nums" : ""} ${className}`}
      {...props}
    />
  );
}

export function MissingValue() {
  return (
    <span>
      —<span className="sr-only"> Not provided</span>
    </span>
  );
}

export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-overlay">
      <button
        type="button"
        className="h-full flex-1 cursor-default"
        aria-label="Close panel"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
        className="flex h-full w-full max-w-[560px] flex-col border-l border-border bg-popover text-popover-foreground shadow-[var(--shadow-overlay)]"
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 id="sheet-title" className="text-base font-semibold leading-6">
            {title}
          </h2>
          <Button type="button" variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-4">{children}</div>
      </div>
    </div>
  );
}
