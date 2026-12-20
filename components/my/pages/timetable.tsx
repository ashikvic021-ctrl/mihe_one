"use client";
import { useMemo, useState } from "react";
import { CalendarRange, TriangleAlert } from "lucide-react";
import { usePortal } from "@/components/my/portal-context";
import { PageHeader, StatusChip } from "@/components/my/kit";
import { Button } from "@/components/my/ui";
import { cn } from "@/lib/my/utils";
import type { ClassItem } from "@/lib/my/types";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const START_HOUR = 8;
const END_HOUR = 18;
const ROW = 52;
const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
const overlaps = (a: ClassItem, b: ClassItem) => minutes(a.start) < minutes(b.end) && minutes(b.start) < minutes(a.end);

export default function TimetablePage() {
  const { data, actions } = usePortal();
  const classes = useMemo(() => data.classes.filter((c) => DAYS.includes(c.day)), [data.classes]);
  const [choice, setChoice] = useState<Record<string, string>>({});
  const clashes = useMemo(() => {
    const found: [ClassItem, ClassItem][] = [];
    DAYS.forEach((day) => {
      const list = classes.filter((c) => c.day === day);
      for (let i = 0; i < list.length; i += 1) for (let j = i + 1; j < list.length; j += 1) if (overlaps(list[i], list[j])) found.push([list[i], list[j]]);
    });
    return found;
  }, [classes]);
  const clashIds = new Set(clashes.flat().map((c) => c.id));
  const hours = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);
  const alternatives = (c: ClassItem) => data.classOptions.filter((o) => o.unit_code === c.unit_code && o.type === c.type && o.id !== c.id);
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="My study" title="Timetable" description="Your weekly classes for this study period, in Melbourne time. Times run from 8am to 6pm."
        actions={<StatusChip tone="info">{classes.length} classes a week</StatusChip>} />
      {clashes.length > 0 && (
        <div className="rounded-xl border border-danger/30 bg-danger-soft p-4">
          <p className="flex items-center gap-2 font-semibold text-danger"><TriangleAlert aria-hidden="true" className="h-4 w-4" /> {clashes.length} timetable clash{clashes.length === 1 ? "" : "es"}</p>
          <ul className="mt-1 space-y-0.5 text-[13px] text-danger">
            {clashes.map(([a, b]) => <li key={`${a.id}-${b.id}`}>{a.unit_code} {a.type} overlaps {b.unit_code} {b.type} on {a.day}</li>)}
          </ul>
        </div>
      )}
      <section className="overflow-x-auto rounded-2xl border border-border bg-card p-3 shadow-card">
        <div className="min-w-[720px]">
          <div className="grid grid-cols-[64px_repeat(5,1fr)]">
            <div />
            {DAYS.map((d) => <div key={d} className="pb-2 text-center text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">{d}</div>)}
          </div>
          <div className="grid grid-cols-[64px_repeat(5,1fr)]">
            <div>
              {hours.map((h) => (
                <div key={h} className="relative border-t border-border" style={{ height: ROW }}>
                  <span className="tnum absolute -top-2 left-0 bg-card pr-1 text-[11px] text-muted-foreground">{String(h).padStart(2, "0")}:00</span>
                </div>
              ))}
            </div>
            {DAYS.map((day) => (
              <div key={day} className="relative border-l border-border">
                {hours.map((h) => <div key={h} className="border-t border-border" style={{ height: ROW }} />)}
                {classes.filter((c) => c.day === day).map((c) => {
                  const top = ((minutes(c.start) - START_HOUR * 60) / 60) * ROW;
                  const height = ((minutes(c.end) - minutes(c.start)) / 60) * ROW - 4;
                  const clash = clashIds.has(c.id);
                  return (
                    <div key={c.id} className={cn("absolute inset-x-1 overflow-hidden rounded-lg border p-1.5 text-[11px] leading-tight", clash ? "border-danger/40 bg-danger-soft text-danger" : "border-brand/30 bg-brand-tint text-brand")} style={{ top, height }}>
                      <p className="font-bold">{c.unit_code}</p>
                      <p className="font-medium">{c.type}</p>
                      <p className="tnum">{c.start}–{c.end}</p>
                      <p className="truncate">{c.room}</p>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
        <h2 className="mb-3 flex items-center gap-2 font-heading text-[15px] font-semibold text-foreground"><CalendarRange aria-hidden="true" className="h-4 w-4 text-brand" /> Class registration</h2>
        <ul className="divide-y divide-border">
          {classes.map((c) => {
            const seats = Math.max(0, c.capacity - c.enrolled);
            const alts = alternatives(c);
            return (
              <li key={c.id} className="flex flex-wrap items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-medium text-foreground">{c.unit_code} · {c.type}</p>
                  <p className="text-[12px] text-muted-foreground">{c.day} {c.start}–{c.end} · {c.room} · {c.campus}</p>
                </div>
                <StatusChip tone={seats === 0 ? "danger" : seats < 5 ? "warn" : "good"}>{seats === 0 ? "Full — waitlist" : `${seats} seats left`}</StatusChip>
                {alts.length > 0 && (
                  <span className="flex w-full items-center gap-2 sm:w-auto">
                    <label htmlFor={`alt-${c.id}`} className="sr-only">Change {c.unit_code} {c.type} time</label>
                    <select id={`alt-${c.id}`} value={choice[c.id] || ""} onChange={(e) => setChoice((p) => ({ ...p, [c.id]: e.target.value }))} className="h-8 rounded-md border border-border bg-card px-2 text-[12.5px]">
                      <option value="">Change time…</option>
                      {alts.map((o) => <option key={o.id} value={o.id} disabled={o.enrolled >= o.capacity}>{o.day} {o.start}–{o.end} · {o.room}{o.enrolled >= o.capacity ? " (full)" : ""}</option>)}
                    </select>
                    <Button variant="outline" size="sm" disabled={!choice[c.id]} onClick={() => { actions.switchClass(choice[c.id]); setChoice((p) => ({ ...p, [c.id]: "" })); }}>Switch</Button>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-[12.5px] text-muted-foreground">Switching checks seats and clashes before it saves. {data.period.next ? `Registration for ${data.period.next.name} opens ${new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "long", year: "numeric", timeZone: "Australia/Melbourne" }).format(new Date(data.period.next.enrolmentOpens))}.` : ""}</p>
      </section>
    </div>
  );
}
