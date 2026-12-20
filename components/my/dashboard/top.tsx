"use client";
import Link from "next/link";
import {
  AlertTriangle, ArrowRight, CalendarClock, CheckCircle2, ChevronRight, Contact, FileCheck2, Lock, MessageSquare, ShieldCheck, TrendingDown, TrendingUp, Wallet,
} from "lucide-react";
import { usePortal, useUi } from "@/components/my/portal-context";
import { CountUp, ProgressRing, StatusChip } from "@/components/my/kit";
import { cn } from "@/lib/my/utils";
import { ATTENDANCE_THRESHOLD } from "@/lib/my/config";
import { courseProgress, feeTotals, nextClassOccurrence, nextUpItems, nextUpSubtitle } from "@/lib/my/derive";
import { clock, countdownLabel, fmtDate, fmtDayLong, fmtMoney, fmtTime, greeting, initials } from "@/lib/my/format";

const STANDING: Record<string, { label: string; className: string }> = {
  good: { label: "Good standing", className: "bg-good-soft text-good" },
  risk: { label: "At risk", className: "bg-warn-soft text-warn" },
  hold: { label: "On hold", className: "bg-danger-soft text-danger" },
};

export function GreetingBand() {
  const { data } = usePortal();
  const { open, ask } = useUi();
  const student = data.student;
  const standing = STANDING[student.standing] || STANDING.good;
  const now = clock();
  const next = data.classes
    .map((c) => ({ cls: c, when: nextClassOccurrence(c, now) }))
    .filter((x): x is { cls: (typeof data.classes)[number]; when: Date } => !!x.when)
    .sort((a, b) => a.when.getTime() - b.when.getTime())[0];
  return (
    <section className="navy-band relative overflow-hidden rounded-2xl px-5 py-5 text-white md:px-7 md:py-6">
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border border-white/10" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-6 -top-10 h-40 w-40 rounded-full border border-white/10" />
      <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-white/60" suppressHydrationWarning>{fmtDayLong(now)}</p>
          <h1 className="mt-1 font-heading text-[26px] font-semibold leading-tight tracking-tight md:text-[32px]" suppressHydrationWarning>
            {greeting(now)}, {student.preferred_name || student.full_name.split(" ")[0]}
          </h1>
          <p className="mt-1.5 text-[13.5px] text-white/75">{student.course_title} · Year {student.year} · {student.campus}</p>
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[12px] font-semibold text-white">
              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />{data.period.short} · Week {data.period.week} of {data.period.weeks}
            </span>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold ${standing.className}`}>
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />{standing.label}
            </span>
            {next && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[12px] font-medium text-white/85" suppressHydrationWarning>
                Next: {next.cls.unit_code} {next.cls.type}, {next.cls.day} {fmtTime(next.when)}
              </span>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={() => open("id")} className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-3.5 text-[12.5px] font-semibold text-[#0e2140] transition-transform hover:-translate-y-0.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#e8effc] text-[10.5px] text-[#1f5fd6]">{initials(student.full_name)}</span>Digital ID
          </button>
          <button type="button" onClick={() => ask()} className="inline-flex h-10 items-center gap-2 rounded-full bg-white/10 px-3.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-white/20">
            <MessageSquare className="h-4 w-4" aria-hidden="true" /> Ask MIHE
          </button>
          <Link href="/me/details" className="hidden h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 sm:inline-flex" aria-label="Open my details">
            <Contact className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

const KIND = {
  class: { label: "Class", icon: CalendarClock, tile: "bg-brand-tint text-brand" },
  assessment: { label: "Assessment", icon: FileCheck2, tile: "bg-warn-soft text-warn" },
  fee: { label: "Payment", icon: Wallet, tile: "bg-danger-soft text-danger" },
};

export function NextUpStrip() {
  const { data } = usePortal();
  const items = nextUpItems(data, 3);
  return (
    <section aria-labelledby="next-up-heading">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h2 id="next-up-heading" className="font-heading text-[15px] font-semibold text-foreground">Next up</h2>
        <Link href="/me/today" className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-brand hover:underline">Open today <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
      </div>
      <div className="scrollbar-slim -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
        {items.map((item, i) => {
          const kind = KIND[item.kind] || KIND.class;
          const Icon = kind.icon;
          return (
            <article key={item.id} className="rise flex min-w-[258px] snap-start flex-col rounded-2xl border border-border bg-card p-4 shadow-card md:min-w-0" style={{ animationDelay: `${i * 40}ms` }}>
              <div className="flex items-center gap-2">
                <span className={cn("flex h-7 w-7 items-center justify-center rounded-lg", kind.tile)}><Icon className="h-3.5 w-3.5" aria-hidden="true" /></span>
                <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted-foreground">{kind.label}</span>
              </div>
              <h3 className="mt-2 font-heading text-[15px] font-semibold leading-snug text-foreground">{item.title}</h3>
              <p className="mt-0.5 line-clamp-2 text-[12.5px] leading-relaxed text-muted-foreground">{item.meta}</p>
              <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                <span className="tnum text-[12px] font-semibold text-brand" suppressHydrationWarning>{nextUpSubtitle(item)}</span>
                <Link href={item.to} className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[11.5px] font-semibold text-foreground transition-colors hover:border-brand/50 hover:bg-brand-tint hover:text-brand">{item.actionLabel}</Link>
              </div>
            </article>
          );
        })}
        {items.length === 0 && <div className="rounded-2xl border border-dashed border-border bg-card p-4 text-[13px] text-muted-foreground md:col-span-3">Nothing scheduled in the next few days.</div>}
      </div>
    </section>
  );
}

export function ActionCentre() {
  const { data } = usePortal();
  const holds = data.holds.filter((h) => h.status !== "cleared");
  const tasks = data.tasks.filter((t) => t.status !== "completed" && (t.mandatory || t.important));
  const items = [
    ...holds.map((h) => ({ key: `hold-${h.id}`, tone: "danger", icon: Lock, title: h.title, detail: `Blocks ${h.blocks.toLowerCase()}. ${h.detail}`, action: "Clear hold", to: "/me/fees", meta: "Account hold" })),
    ...tasks.map((t) => ({
      key: `task-${t.id}`, tone: t.mandatory ? "warn" : "info", icon: AlertTriangle, title: t.title, detail: t.detail, action: t.cta_label || "Open task",
      to: t.cta_path || "/me/tasks", meta: `${t.mandatory ? "Mandatory" : "Action needed"} · ${countdownLabel(t.due)}`,
    })),
  ];
  if (items.length === 0) {
    return (
      <section aria-labelledby="action-heading" className="rounded-2xl border border-good/20 bg-good-soft px-4 py-3.5">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-good" aria-hidden="true" />
          <div>
            <h2 id="action-heading" className="font-heading text-[14px] font-semibold text-good">Nothing is blocking you</h2>
            <p className="text-[12.5px] text-good/80">You have no mandatory tasks or account holds right now.</p>
          </div>
        </div>
      </section>
    );
  }
  return (
    <section aria-labelledby="action-heading">
      <div className="mb-2.5 flex items-center gap-2">
        <h2 id="action-heading" className="font-heading text-[15px] font-semibold text-foreground">Needs you</h2>
        <span className="tnum rounded-full bg-danger-soft px-2 py-0.5 text-[11px] font-bold text-danger">{items.length}</span>
      </div>
      <ul className="grid gap-2.5 md:grid-cols-2">
        {items.map((item) => {
          const Icon = item.icon;
          const tone = item.tone === "danger" ? "border-danger/25 bg-danger-soft/70 text-danger" : item.tone === "warn" ? "border-warn/25 bg-warn-soft/70 text-warn" : "border-info/25 bg-info-soft/70 text-info";
          return (
            <li key={item.key} className={`flex flex-col gap-2 rounded-2xl border p-3.5 ${tone}`}>
              <div className="flex items-start gap-2.5">
                <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] opacity-80">{item.meta}</p>
                  <p className="mt-0.5 font-heading text-[14px] font-semibold leading-snug text-foreground">{item.title}</p>
                  <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-muted-foreground">{item.detail}</p>
                </div>
              </div>
              <Link href={item.to} className="inline-flex w-fit items-center gap-1 rounded-full bg-card px-3 py-1.5 text-[12px] font-semibold text-foreground shadow-sm transition-transform hover:-translate-y-0.5">
                {item.action} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Tile({ label, to, children, footer }: { label: string; to: string; children: React.ReactNode; footer?: string }) {
  return (
    <Link href={to} className="group flex flex-col rounded-2xl border border-border bg-card p-4 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lift">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </div>
      <div className="mt-3 flex-1">{children}</div>
      {footer && <div className="mt-3 border-t border-border pt-2 text-[11.5px] text-muted-foreground">{footer}</div>}
    </Link>
  );
}

export function KpiRow() {
  const { data } = usePortal();
  const student = data.student;
  const progress = courseProgress(student, data.units);
  const fees = feeTotals(data.fees);
  const periods = student.gpa_by_period;
  const last = periods[periods.length - 1];
  const prev = periods[periods.length - 2];
  const delta = last && prev ? last.gpa - prev.gpa : 0;
  const attendance = Number(student.attendance || 0);
  const aboveThreshold = attendance >= ATTENDANCE_THRESHOLD;
  return (
    <section aria-label="Key indicators" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <Tile label="Course progress" to="/me/course" footer={`${progress.credits} of ${progress.required} credit points`}>
        <div className="flex items-center gap-3">
          <ProgressRing value={progress.percent} size={54} stroke={6}><span className="tnum text-[12px] font-bold text-foreground">{progress.percent}%</span></ProgressRing>
          <div>
            <p className="tnum font-heading text-[20px] font-semibold leading-none text-foreground">{progress.passedCount}/{progress.totalCount}</p>
            <p className="mt-1 text-[11.5px] leading-tight text-muted-foreground">units passed</p>
          </div>
        </div>
      </Tile>
      <Tile label="Course GPA" to="/me/results" footer={`Out of 7 · last period ${last?.period || "—"}`}>
        <div className="flex items-end gap-2">
          <p className="tnum font-heading text-[26px] font-semibold leading-none text-foreground"><CountUp value={student.gpa} decimals={1} /></p>
          <span className={`mb-0.5 inline-flex items-center gap-0.5 text-[11.5px] font-semibold ${delta >= 0 ? "text-good" : "text-danger"}`}>
            {delta >= 0 ? <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" /> : <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />}
            {delta >= 0 ? "+" : ""}{delta.toFixed(1)}
            <span className="sr-only"> since the period before</span>
          </span>
        </div>
        <div className="mt-2.5 flex items-end gap-1" aria-hidden="true">
          {periods.map((p, i) => (
            <span key={p.period} className="flex-1"><span className="animate-grow-y block w-full rounded-t bg-brand/25" style={{ height: `${Math.max(6, (p.gpa / 7) * 34)}px`, ["--i" as string]: i }} /></span>
          ))}
        </div>
      </Tile>
      <Tile label="Attendance" to="/me/course" footer={`Threshold ${ATTENDANCE_THRESHOLD}% this period`}>
        <p className="tnum font-heading text-[26px] font-semibold leading-none text-foreground"><CountUp value={attendance} suffix="%" /></p>
        <div className="relative mt-3 h-2 w-full rounded-full bg-muted">
          <div className={`animate-grow-x h-2 rounded-full ${aboveThreshold ? "bg-good" : "bg-danger"}`} style={{ width: `${Math.min(100, attendance)}%` }} />
          <span className="absolute -top-1 h-4 w-px bg-foreground/40" style={{ left: `${ATTENDANCE_THRESHOLD}%` }} aria-hidden="true" />
        </div>
        <p className={`mt-2 text-[11.5px] font-semibold ${aboveThreshold ? "text-good" : "text-danger"}`}>{aboveThreshold ? "Above threshold" : "Below threshold"}</p>
      </Tile>
      <Tile label="Fees outstanding" to="/me/fees" footer={fees.nextDueDate ? `Next ${fmtMoney(fees.nextDueAmount)} due ${fmtDate(fees.nextDueDate)}` : "No upcoming instalments"}>
        <p className={`tnum font-heading text-[24px] font-semibold leading-none ${fees.overdue > 0 ? "text-danger" : "text-foreground"}`}>{fmtMoney(fees.outstanding)}</p>
        <div className="mt-2.5">
          {fees.overdue > 0 ? <StatusChip tone="danger" dot>{fmtMoney(fees.overdue)} overdue</StatusChip> : <StatusChip tone="good" dot>Nothing overdue</StatusChip>}
        </div>
      </Tile>
    </section>
  );
}
