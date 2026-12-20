import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Lock } from "lucide-react";
import { cx, panelClass } from "@/components/ui";

/** Server-safe building blocks for My MIHE. Interactive pieces are in portal-client.tsx. */

export const WEEKDAYS = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] as const;
export const SHORT_DAYS = ["", "Mon", "Tue", "Wed", "Thu", "Fri"] as const;
export const KIND_LABEL: Record<string, string> = { lecture: "Lecture", tutorial: "Tutorial", lab: "Lab", workshop: "Workshop" };

/** Monday = 1 ... Sunday = 7, in Melbourne time. */
export function melbourneWeekday(d = new Date()) {
  const name = d.toLocaleDateString("en-AU", { weekday: "short", timeZone: "Australia/Melbourne" });
  return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(name) + 1;
}
export function melbourneTime(d = new Date()) {
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Australia/Melbourne" });
}
export function greeting(d = new Date()) {
  const h = Number(melbourneTime(d).slice(0, 2));
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}
export const daysUntil = (iso: string, now = Date.now()) => Math.ceil((new Date(iso).getTime() - now) / 86400000);
export function dueLabel(iso: string, now = Date.now()) {
  const n = daysUntil(iso, now);
  if (n < 0) return `Overdue by ${-n} day${n === -1 ? "" : "s"}`;
  if (n === 0) return "Due today";
  if (n === 1) return "Due tomorrow";
  return `Due in ${n} days`;
}

/** A dashboard widget: card, title row, optional link and a lock for widgets MIHE requires. */
export function Widget({ title, icon, href, linkLabel = "View all", required, children, className, i = 0 }: {
  title: string; icon?: ReactNode; href?: string; linkLabel?: string; required?: boolean; children: ReactNode; className?: string; i?: number;
}) {
  return (
    <section aria-label={title} className={cx(panelClass, "animate-rise flex min-w-0 flex-col p-5", className)} style={{ ["--i" as string]: i }}>
      <header className="mb-3.5 flex items-center gap-2">
        {icon && <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-teal-soft text-teal [&>svg]:size-4" aria-hidden>{icon}</span>}
        <h2 className="min-w-0 flex-1 truncate text-[16px] font-semibold text-ink">{title}</h2>
        {required && <span className="text-ink-4" title="MIHE keeps this widget on your dashboard"><Lock className="size-3.5" aria-label="Required widget" /></span>}
        {href && (
          <Link href={href} className="inline-flex items-center gap-1 rounded text-[13.5px] font-medium text-teal hover:text-teal-strong">
            {linkLabel}<ArrowRight className="size-3.5" aria-hidden />
          </Link>
        )}
      </header>
      <div className="min-w-0 flex-1">{children}</div>
    </section>
  );
}

/** Circular progress, e.g. units passed out of the course total. */
export function ProgressRing({ value, max, size = 76, label, children }: { value: number; max: number; size?: number; label: string; children?: ReactNode }) {
  const r = (size - 10) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.min(1, Math.max(0, value / Math.max(1, max)));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={8} className="stroke-surface-3" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={8} strokeLinecap="round" className="ring-draw stroke-teal"
          strokeDasharray={c} strokeDashoffset={c * (1 - p)} style={{ ["--ring-from" as string]: c }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

/** Small coloured chip for grades and unit status. Always text, never colour alone. */
const CHIP = {
  passed: "bg-good-bg text-good", enrolled: "bg-info-bg text-info", planned: "bg-surface-2 text-ink-2", failed: "bg-bad-bg text-bad", withdrawn: "bg-surface-3 text-ink-3",
  mandatory: "bg-bad-bg text-bad", overdue: "bg-warn-bg text-warn-ink", important: "bg-warn-bg text-warn-ink", info: "bg-info-bg text-info", good: "bg-good-bg text-good", neutral: "bg-surface-2 text-ink-2",
} as const;
export function Chip({ tone = "neutral", children, className }: { tone?: keyof typeof CHIP; children: ReactNode; className?: string }) {
  return <span className={cx("inline-flex h-[22px] items-center whitespace-nowrap rounded-full px-2.5 text-[12.5px] font-medium", CHIP[tone], className)}>{children}</span>;
}

export const STATUS_WORD: Record<string, string> = { passed: "Passed", enrolled: "Enrolled", planned: "Planned", failed: "Failed", withdrawn: "Withdrawn" };
