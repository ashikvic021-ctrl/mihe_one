import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function PageHeader({ title, description, eyebrow, actions }: { title: string; description?: string; eyebrow?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-teal">{eyebrow}</p>}
        <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
        {description && <p className="mt-1 max-w-3xl text-sm text-ink-3">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ className, children, ...rest }: ComponentProps<"section">) {
  return (
    <section className={cx("rounded-xl border border-line bg-surface", className)} {...rest}>
      {children}
    </section>
  );
}

export function CardHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-3.5">
      <div>
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-ink-3">{description}</p>}
      </div>
      {action}
    </div>
  );
}

const TONES = {
  neutral: "bg-surface-2 text-ink-2 border-line",
  good: "bg-good-bg text-good border-transparent",
  warn: "bg-warn-bg text-warn border-transparent",
  bad: "bg-bad-bg text-bad border-transparent",
  info: "bg-info-bg text-teal-strong border-transparent",
  navy: "bg-navy text-white border-transparent",
} as const;
export type Tone = keyof typeof TONES;

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cx("inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-0.5 text-xs font-medium", TONES[tone], className)}>{children}</span>;
}

const STATUS_TONE: Record<string, Tone> = {
  open: "info", new: "info", in_progress: "warn", awaiting_student: "neutral", resolved: "good", closed: "neutral", done: "good", cancelled: "neutral",
  pending: "warn", approved: "good", rejected: "bad", running: "info", waiting_approval: "warn", completed: "good", failed: "bad", skipped: "bad",
  active: "good", on_leave: "warn", withdrawn: "neutral", satisfactory: "good", monitoring: "warn", at_risk: "bad",
  urgent: "bad", high: "warn", normal: "neutral", low: "neutral", evidence_submitted: "info", complete: "good", treating: "warn", accepted: "neutral",
  operational: "good", fault: "bad", maintenance: "warn", retired: "neutral", ok: "good", waiting: "warn",
};
const STATUS_LABEL: Record<string, string> = { waiting_approval: "Waiting for approval", at_risk: "At risk", awaiting_student: "Awaiting student", in_progress: "In progress", on_leave: "On leave", evidence_submitted: "Evidence submitted", skipped: "Paused / skipped" };

export function StatusBadge({ status }: { status: string }) {
  const label = STATUS_LABEL[status] ?? status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, " ");
  return <Badge tone={STATUS_TONE[status] ?? "neutral"}>{label}</Badge>;
}

const BTN = {
  primary: "bg-navy text-white hover:bg-navy-2 dark:bg-teal dark:text-navy dark:hover:bg-teal-strong",
  accent: "bg-teal text-white hover:bg-teal-strong dark:text-navy",
  secondary: "border border-line-strong bg-surface text-ink hover:bg-surface-2",
  ghost: "text-ink-2 hover:bg-surface-2",
  danger: "border border-bad/30 bg-bad-bg text-bad hover:border-bad/60",
} as const;
export const buttonClass = (variant: keyof typeof BTN = "primary", size: "sm" | "md" = "md") =>
  cx("inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50", size === "sm" ? "h-8 px-2.5 text-xs" : "h-9 px-3.5 text-sm", BTN[variant]);

export function Button({ variant = "primary", size = "md", className, ...rest }: ComponentProps<"button"> & { variant?: keyof typeof BTN; size?: "sm" | "md" }) {
  return <button className={cx(buttonClass(variant, size), className)} {...rest} />;
}

export function LinkButton({ variant = "secondary", size = "md", className, ...rest }: ComponentProps<typeof Link> & { variant?: keyof typeof BTN; size?: "sm" | "md" }) {
  return <Link className={cx(buttonClass(variant, size), className)} {...rest} />;
}

export const inputClass = "h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-3 focus:border-teal focus:outline-none";
export const labelClass = "mb-1 block text-xs font-medium text-ink-2";

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="px-5 py-10 text-center">
      <p className="text-sm font-medium text-ink">{title}</p>
      {children && <p className="mt-1 text-sm text-ink-3">{children}</p>}
    </div>
  );
}

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm [&_td]:px-4 [&_td]:py-3 [&_th]:px-4 [&_th]:py-2.5 [&_th]:text-xs [&_th]:font-medium [&_th]:text-ink-3 [&_thead]:border-b [&_thead]:border-line [&_tbody_tr]:border-b [&_tbody_tr]:border-line [&_tbody_tr:last-child]:border-0 [&_tbody_tr:hover]:bg-surface-2/60">
        {children}
      </table>
    </div>
  );
}

export function Tabs({ items, current }: { items: { href: string; label: string; key: string; count?: number }[]; current: string }) {
  return (
    <nav className="mb-4 flex gap-1 border-b border-line" aria-label="Views">
      {items.map((i) => (
        <Link key={i.key} href={i.href} aria-current={i.key === current ? "page" : undefined}
          className={cx("-mb-px border-b-2 px-3 py-2 text-sm", i.key === current ? "border-teal font-medium text-ink" : "border-transparent text-ink-3 hover:text-ink")}>
          {i.label}{i.count !== undefined && <span className="ml-1.5 rounded bg-surface-2 px-1.5 text-xs text-ink-3 tabular">{i.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

export function SyntheticNote() {
  return <Badge tone="info">Synthetic demonstration data</Badge>;
}
