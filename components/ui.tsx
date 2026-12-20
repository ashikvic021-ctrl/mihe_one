import { CountUp } from "./motion";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { ChevronLeft, ChevronRight, CircleAlert, Info, Inbox } from "lucide-react";

/**
 * MIHE ONE component library (server-safe primitives).
 * Interactive pieces live in data-table.tsx, overlays.tsx and action-form.tsx.
 * See docs/DESIGN_SYSTEM.md for usage rules.
 */

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

// ───────────────────────── Page structure ─────────────────────────

/** Compact page header: title, one optional line of context, actions on the right. */
export function PageHeader({ title, description, meta, actions, eyebrow }: { title: ReactNode; description?: ReactNode; meta?: ReactNode; eyebrow?: string; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-line pb-5">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-[12.5px] text-ink-4">{eyebrow}</p>}
        <h1 className="text-[22px] font-semibold leading-tight tracking-[-0.02em] text-ink">{title}</h1>
        {(description || meta) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-ink-3">
            {meta}
            {description && <p className="max-w-3xl">{description}</p>}
          </div>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/** A titled region separated by whitespace and a hairline, not a box. */
/** Card surface used across the app (look A). */
export const panelClass = "rounded-2xl border border-line bg-surface shadow-quiet";

export function Section({ title, description, action, children, className, id, panel }: { title?: ReactNode; description?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; id?: string; panel?: boolean }) {
  return (
    <div className={cx("min-w-0", panel && "rounded-md border border-line bg-surface px-5 pb-5 pt-4", className)} id={id}>
      {title && (
        <div className={cx("mb-4 flex items-baseline justify-between gap-3", panel && "-mx-5 border-b border-line px-5 pb-3")}>
          <div className="min-w-0">
            <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">{title}</h2>
            {description && <p className="mt-0.5 text-[12.5px] text-ink-3">{description}</p>}
          </div>
          {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

/** A bordered surface. Use for tables, forms and grouped records, not for every block. */
export function Card({ className, children, as = "div", ...rest }: ComponentProps<"div"> & { as?: "div" | "section" | "article" }) {
  const Tag = as;
  return (
    <Tag className={cx("rounded-2xl border border-line bg-surface shadow-quiet", className)} {...rest}>
      {children}
    </Tag>
  );
}
export const Panel = Card;

export function CardHeader({ title, description, action }: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
      <div className="min-w-0">
        <h2 className="text-[15px] font-medium text-ink">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-ink-3">{description}</p>}
      </div>
      {action}
    </div>
  );
}
export const PanelHeader = CardHeader;

/** Small uppercase label for groups inside a side panel. */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx("text-[12px] font-medium uppercase tracking-[0.06em] text-ink-3", className)}>{children}</p>;
}

// ───────────────────────── Status ─────────────────────────

const TONES = {
  neutral: "bg-surface-2 text-ink-2",
  good: "bg-good-bg text-good",
  warn: "bg-warn-bg text-warn-ink",
  bad: "bg-bad-bg text-bad",
  info: "bg-info-bg text-info",
  navy: "bg-surface-2 text-ink",
  outline: "border border-line text-ink-2",
} as const;
export type Tone = keyof typeof TONES;

/** Quiet tag for categories and counts. Use Status for state. */
export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cx("inline-flex h-5 items-center gap-1 whitespace-nowrap rounded px-1.5 text-[12.5px] font-medium leading-none", TONES[tone], className)}>{children}</span>;
}

const DOT = { neutral: "bg-ink-4", good: "bg-good", warn: "bg-warn", bad: "bg-bad", info: "bg-info", navy: "bg-navy", outline: "bg-ink-4" } as const;

export const STATUS_TONE: Record<string, Tone> = {
  open: "info", new: "info", in_progress: "warn", awaiting_student: "neutral", resolved: "good", closed: "neutral", done: "good", cancelled: "neutral",
  pending: "warn", approved: "good", rejected: "bad", running: "info", waiting_approval: "warn", completed: "good", failed: "bad", skipped: "bad",
  active: "good", on_leave: "warn", withdrawn: "neutral", satisfactory: "good", monitoring: "warn", at_risk: "bad",
  urgent: "bad", high: "warn", normal: "neutral", low: "neutral", evidence_submitted: "info", complete: "good", treating: "warn", accepted: "neutral",
  operational: "good", fault: "bad", maintenance: "warn", retired: "neutral", ok: "good", waiting: "warn", under_review: "warn", suspended: "bad",
};
const STATUS_LABEL: Record<string, string> = { waiting_approval: "Waiting for approval", at_risk: "At risk", awaiting_student: "Awaiting student", in_progress: "In progress", on_leave: "On leave", evidence_submitted: "Evidence submitted", skipped: "Paused" };
export const statusLabel = (status: string) => STATUS_LABEL[status] ?? status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, " ");

/** State as a coloured dot plus a text label. Colour is never the only signal. */
export function Status({ status, tone, label, className }: { status: string; tone?: Tone; label?: string; className?: string }) {
  const t = tone ?? STATUS_TONE[status] ?? "neutral";
  return (
    <span className={cx("inline-flex items-center gap-1.5 whitespace-nowrap text-[14px] text-ink-2", className)}>
      <span className={cx("size-1.5 shrink-0 rounded-full", DOT[t])} aria-hidden />
      {label ?? statusLabel(status)}
    </span>
  );
}
export const StatusBadge = Status;

/** Priority is only emphasised when it matters. */
export function Priority({ value }: { value: string }) {
  if (value === "urgent") return <span className="text-[14px] font-medium text-bad">Urgent</span>;
  if (value === "high") return <span className="text-[14px] font-medium text-warn-ink">High</span>;
  return <span className="text-[14px] text-ink-3">{statusLabel(value)}</span>;
}

// ───────────────────────── Buttons ─────────────────────────

const BTN = {
  primary: "bg-primary text-on-primary hover:bg-primary-hover",
  accent: "bg-teal text-white hover:bg-teal-strong dark:text-[#06142c]",
  secondary: "border border-line-strong bg-surface text-ink hover:bg-surface-2 hover:border-ink-4/50",
  ghost: "text-ink-2 hover:bg-surface-2 hover:text-ink",
  danger: "border border-line-strong bg-surface text-bad hover:border-bad/50 hover:bg-bad-bg",
} as const;
export type ButtonVariant = keyof typeof BTN;
export const buttonClass = (variant: ButtonVariant = "primary", size: "sm" | "md" = "md") =>
  cx(
    "inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-3.5 [&_svg]:shrink-0",
    size === "sm" ? "h-7 px-2.5 text-[12.5px]" : "h-8 px-3 text-[13px]",
    BTN[variant],
  );

export function Button({ variant = "primary", size = "md", className, ...rest }: ComponentProps<"button"> & { variant?: ButtonVariant; size?: "sm" | "md" }) {
  return <button className={cx(buttonClass(variant, size), className)} {...rest} />;
}

export function LinkButton({ variant = "secondary", size = "md", className, ...rest }: ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: "sm" | "md" }) {
  return <Link className={cx(buttonClass(variant, size), className)} {...rest} />;
}

/** Inline text link in the interactive colour. */
export function TextLink({ className, ...rest }: ComponentProps<typeof Link>) {
  return <Link className={cx("font-medium text-teal-strong hover:text-teal-strong hover:underline underline-offset-2", className)} {...rest} />;
}

// ───────────────────────── Forms ─────────────────────────

const CONTROL = "field-input rounded-md border border-line-strong bg-surface text-ink placeholder:text-ink-4 transition-[border-color,box-shadow] duration-150 hover:border-ink-4/60 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/15 disabled:bg-surface-2 disabled:text-ink-3";
/** Class for an input/select. Width defaults to full; pass e.g. "w-auto" or "w-64" for inline toolbars. */
export const control = ({ size = "md", width = "w-full" }: { size?: "sm" | "md"; width?: string } = {}) =>
  cx(CONTROL, width, size === "sm" ? "h-7 px-2 text-[12.5px]" : "h-8 px-2.5 text-[13px]");
export const inputClass = control();
export const textareaClass = cx(CONTROL, "w-full min-h-20 px-2.5 py-1.5 text-[14px] leading-relaxed");
export const selectClass = inputClass;
export const labelClass = "mb-1 block text-[13.5px] font-medium text-ink-2";
export const checkboxClass = "size-3.5 rounded-[3px] border-line-strong accent-teal";

/** Label + control + hint + inline error (shown by CSS once the control is invalid after interaction). */
export function Field({ label, htmlFor, required, hint, error, children, className }: { label: string; htmlFor: string; required?: boolean; hint?: ReactNode; error?: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className={labelClass} htmlFor={htmlFor}>
        {label}
        {required ? <span className="ml-0.5 text-bad" aria-hidden>*</span> : <span className="ml-1 font-normal text-ink-4">optional</span>}
      </label>
      {children}
      {error && <p className="field-error mt-1 hidden text-xs text-bad" role="alert">{error}</p>}
      {hint && <p className="mt-1 text-xs text-ink-3">{hint}</p>}
    </div>
  );
}

/** Groups related fields with a small heading. */
export function Fieldset({ legend, children, className }: { legend: string; children: ReactNode; className?: string }) {
  return (
    <fieldset className={cx("space-y-3", className)}>
      <legend className="mb-2 text-[12px] font-medium uppercase tracking-[0.06em] text-ink-3">{legend}</legend>
      {children}
    </fieldset>
  );
}

// ───────────────────────── Feedback states ─────────────────────────

export function Empty({ title, children, action, compact }: { title: string; children?: ReactNode; action?: ReactNode; compact?: boolean }) {
  return (
    <div className={cx("flex flex-col items-center text-center", compact ? "px-4 py-6" : "px-6 py-12")}>
      {!compact && <Inbox className="mb-3 size-5 text-ink-5" aria-hidden strokeWidth={1.5} />}
      <p className="text-[14px] font-medium text-ink">{title}</p>
      {children && <p className="mt-1 max-w-sm text-[14px] text-ink-3">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center" role="alert">
      <CircleAlert className="mb-3 size-5 text-bad" aria-hidden strokeWidth={1.5} />
      <p className="text-[14px] font-medium text-ink">{title}</p>
      {children && <p className="mt-1 max-w-sm text-[14px] text-ink-3">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <span className={cx("skeleton block h-3", className)} aria-hidden />;
}

/** A quiet inline note, e.g. a restriction or a policy reminder. */
export function Note({ children, tone = "neutral", icon = true }: { children: ReactNode; tone?: "neutral" | "warn" | "info"; icon?: boolean }) {
  return (
    <p className={cx("flex items-start gap-2 text-xs leading-relaxed", tone === "warn" ? "text-warn-ink" : tone === "info" ? "text-info" : "text-ink-3")}>
      {icon && <Info className="mt-px size-3.5 shrink-0" aria-hidden />}
      <span>{children}</span>
    </p>
  );
}

// ───────────────────────── Navigation ─────────────────────────

export function Tabs({ items, current, className }: { items: { href: string; label: string; key: string; count?: number }[]; current: string; className?: string }) {
  return (
    <nav className={cx("mb-4 flex gap-5 overflow-x-auto border-b border-line", className)} aria-label="Views">
      {items.map((i) => {
        const on = i.key === current;
        return (
          <Link key={i.key} href={i.href} aria-current={on ? "page" : undefined}
            className={cx("-mb-px flex items-center gap-1.5 whitespace-nowrap border-b-2 pb-2.5 pt-1 text-[14px] transition-colors", on ? "border-teal font-medium text-ink" : "border-transparent text-ink-3 hover:text-ink")}>
            {i.label}
            {i.count !== undefined && <span className={cx("tabular text-xs", on ? "text-ink-2" : "text-ink-4")}>{i.count}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

/** Two-to-four option switch, e.g. Board / Table. Uses links so it works without JavaScript. */
export function Segmented({ items, current, label }: { items: { key: string; label: ReactNode; href: string }[]; current: string; label: string }) {
  return (
    <nav aria-label={label} className="inline-flex h-8 items-center rounded-md border border-line-strong bg-surface p-0.5">
      {items.map((i) => (
        <Link key={i.key} href={i.href} aria-current={i.key === current ? "page" : undefined}
          className={cx("inline-flex h-full items-center gap-1.5 rounded-[4px] px-2.5 text-xs font-medium [&_svg]:size-3.5", i.key === current ? "bg-surface-3 text-ink" : "text-ink-3 hover:text-ink")}>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}

export function Pagination({ page, pages, total, noun = "records", href }: { page: number; pages: number; total: number; noun?: string; href: (page: number) => string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-2.5 text-xs text-ink-3">
      <span className="tabular">{total.toLocaleString("en-AU")} {noun} · page {page} of {pages}</span>
      <span className="flex items-center gap-1">
        {page > 1 ? <Link className={buttonClass("ghost", "sm")} href={href(page - 1)} aria-label="Previous page"><ChevronLeft /> Previous</Link> : <span className="invisible" aria-hidden><ChevronLeft /> Previous</span>}
        {page < pages ? <Link className={buttonClass("ghost", "sm")} href={href(page + 1)} aria-label="Next page">Next <ChevronRight /></Link> : <span className="invisible" aria-hidden>Next <ChevronRight /></span>}
      </span>
    </div>
  );
}

// ───────────────────────── Data display ─────────────────────────

/** Simple static table. Use DataTable for sortable, filterable operational lists. */
export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx("relative overflow-x-auto", className)}>
      <table className="w-full border-collapse text-left text-[14px] [&_td]:px-4 [&_td]:py-2.5 [&_td]:align-middle [&_th]:h-9 [&_th]:whitespace-nowrap [&_th]:px-4 [&_th]:text-xs [&_th]:font-medium [&_th]:text-ink-3 [&_thead]:border-b [&_thead]:border-line [&_tbody_tr]:border-b [&_tbody_tr]:border-line [&_tbody_tr:last-child]:border-0 [&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-surface-2/60">
        {children}
      </table>
    </div>
  );
}

/** Pure-CSS tooltip: shows on hover and on keyboard focus of the trigger. */
export function Tooltip({ content, children, side = "top", className }: { content: ReactNode; children: ReactNode; side?: "top" | "bottom"; className?: string }) {
  return (
    <span className={cx("group/tt relative inline-flex", className)}>
      {children}
      <span role="tooltip" className={cx("pointer-events-none invisible absolute left-1/2 z-40 w-max max-w-64 -translate-x-1/2 rounded-md bg-[#17212e] px-2.5 py-1.5 text-xs leading-snug text-white opacity-0 shadow-pop transition-opacity duration-150 group-focus-within/tt:visible group-focus-within/tt:opacity-100 group-hover/tt:visible group-hover/tt:opacity-100 dark:bg-surface-3 dark:text-ink", side === "top" ? "bottom-full mb-1.5" : "top-full mt-1.5")}>
        {content}
      </span>
    </span>
  );
}

/** A headline figure. Links to its underlying records; definition and source on hover/focus. */
export function Metric({ label, value, sub, tone, href, definition, source, size = "md" }: { label: string; value: string; sub?: ReactNode; tone?: "good" | "warn" | "bad"; href?: string; definition?: string; source?: string; size?: "lg" | "md" }) {
  const body = (
    <>
      <span className="flex items-center gap-1.5 text-[12.5px] text-ink-3">{label}</span>
      <span className={cx("block text-ink tabular", size === "lg" ? "mt-1.5 text-[26px] font-semibold leading-8 tracking-[-0.025em]" : "mt-1 text-[19px] font-semibold leading-7 tracking-[-0.02em]")}><CountUp value={value} /></span>
      {sub && <span className={cx("mt-1 block text-[12.5px]", tone === "bad" ? "text-bad" : tone === "warn" ? "text-warn-ink" : "text-ink-3")}>{sub}</span>}
    </>
  );
  return (
    <div className="group relative min-w-0">
      {href ? <Link href={href} className="block rounded-md outline-offset-4 transition-colors hover:[&>span:nth-child(2)]:text-teal-strong">{body}</Link> : body}
      {definition && (
        <Tooltip className="absolute right-0 top-0" side="bottom" content={<><span className="block">{definition}</span>{source && <span className="mt-1 block text-white/70 dark:text-ink-3">Source: {source}</span>}</>}>
          <button type="button" className="grid size-5 place-items-center rounded text-ink-4 opacity-0 transition-opacity hover:text-ink-2 focus:opacity-100 group-hover:opacity-100" aria-label={`How ${label} is calculated`}><Info className="size-3.5" /></button>
        </Tooltip>
      )}
    </div>
  );
}

/** Label/value pairs for record metadata. */
export function DescriptionList({ items, className, cols = 1 }: { items: [string, ReactNode][]; className?: string; cols?: 1 | 2 }) {
  return (
    <dl className={cx("grid gap-x-6 gap-y-3 text-[14px]", cols === 2 && "sm:grid-cols-2", className)}>
      {items.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-xs text-ink-3">{k}</dt>
          <dd className="mt-0.5 truncate text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Consistent identity header for any record: students, cases, workflows, assets. */
export function RecordHeader({ title, identifier, status, meta, actions, avatar, kicker }: { title: string; identifier?: string; status?: ReactNode; meta?: { label: string; value: ReactNode }[]; actions?: ReactNode; avatar?: string; kicker?: ReactNode }) {
  return (
    <header className="mb-4 rounded-2xl border border-line bg-surface shadow-quiet p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          {avatar && <span className="grid size-10 shrink-0 place-items-center rounded-md bg-navy text-[14px] font-semibold tracking-tight text-white dark:bg-surface-3 dark:text-ink" aria-hidden>{avatar}</span>}
          <div className="min-w-0">
            {kicker && <p className="mb-0.5 text-xs text-ink-3">{kicker}</p>}
            <h1 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[22px] font-semibold leading-tight tracking-[-0.02em] text-ink">
              <span className="min-w-0">{title}</span>
              {status && <span className="text-base font-normal tracking-normal">{status}</span>}
            </h1>
            {identifier && <p className="mt-0.5 font-mono text-xs text-ink-3">{identifier}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {meta && meta.length > 0 && (
        <dl className="mt-5 grid grid-cols-2 gap-x-8 gap-y-3 sm:flex sm:flex-wrap">
          {meta.map((m) => (
            <div key={m.label} className="min-w-0">
              <dt className="text-xs text-ink-3">{m.label}</dt>
              <dd className="mt-0.5 text-[14px] text-ink">{m.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </header>
  );
}

/** Vertical activity timeline. */
export function Timeline({ items, empty = "No activity yet." }: { items: { id: string; title: ReactNode; meta?: ReactNode; tone?: Tone; body?: ReactNode }[]; empty?: string }) {
  if (items.length === 0) return <p className="py-4 text-[14px] text-ink-3">{empty}</p>;
  return (
    <ol className="relative">
      {items.map((t, i) => (
        <li key={t.id} className="relative flex gap-3 pb-4 last:pb-0">
          {i < items.length - 1 && <span className="absolute left-[3.5px] top-3 h-full w-px bg-line" aria-hidden />}
          <span className={cx("relative z-10 mt-[7px] size-2 shrink-0 rounded-full ring-4 ring-bg", DOT[t.tone ?? "neutral"])} aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-[14px] text-ink">{t.title}</p>
            {t.meta && <p className="text-xs text-ink-3">{t.meta}</p>}
            {t.body && <div className="mt-1.5">{t.body}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Initials for avatars. */
export const initials = (name: string) => name.replace(/^(Dr|Prof|Mr|Ms|Mrs) /, "").split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();

/** Retained for compatibility: synthetic data is now flagged once, in the shell. */
export function SyntheticNote() {
  return null;
}
