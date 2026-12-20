"use client";
import { useMemo } from "react";
import { CalendarPlus, Clock, FileCheck2, MapPin, PartyPopper, Wallet, type LucideIcon } from "lucide-react";
import { usePortal } from "@/components/my/portal-context";
import { EmptyState, PageHeader, StatusChip } from "@/components/my/kit";
import { Button } from "@/components/my/ui";
import { classesOnDay, owing } from "@/lib/my/derive";
import { clock, fmtDate, fmtMoney, fmtTime, isoDateOnly, melbAt, melbourneParts, toDate } from "@/lib/my/format";
import { buildIcs, downloadIcs } from "@/lib/my/ics";
import type { PortalData, Tone } from "@/lib/my/types";

const KIND: Record<string, { icon: LucideIcon; tone: Tone }> = {
  Class: { icon: Clock, tone: "info" },
  Assessment: { icon: FileCheck2, tone: "warn" },
  Event: { icon: PartyPopper, tone: "brand" },
  Payment: { icon: Wallet, tone: "danger" },
};
type Item = { id: string; kind: keyof typeof KIND; sort: string; title: string; meta: string; time: string; place: string; start?: Date | null; end?: Date | null };

function collect(data: PortalData, date: Date): Item[] {
  const key = isoDateOnly(date);
  const weekday = melbourneParts(date).weekday;
  const items: Item[] = [];
  classesOnDay(data.classes, weekday).forEach((c) => items.push({
    id: `class-${c.id}`, kind: "Class", sort: c.start, title: `${c.unit_code} ${c.type}`, meta: c.unit_title, time: `${c.start}–${c.end}`,
    place: c.room, start: melbAt(key, c.start), end: melbAt(key, c.end),
  }));
  data.assessments.filter((a) => isoDateOnly(a.due) === key).forEach((a) => items.push({
    id: `assessment-${a.id}`, kind: "Assessment", sort: "23:59", title: a.title, meta: `${a.unit_code} · ${a.weight}% weighting`, time: fmtTime(a.due), place: "Submit online", start: toDate(a.due),
  }));
  data.events.filter((e) => isoDateOnly(e.date) === key).forEach((e) => items.push({
    id: `event-${e.id}`, kind: "Event", sort: "12:00", title: e.title, meta: e.category, time: fmtTime(e.date), place: e.location, start: toDate(e.date), end: toDate(e.end),
  }));
  data.fees.filter((f) => f.status !== "paid" && isoDateOnly(f.due) === key).forEach((f) => items.push({
    id: `fee-${f.id}`, kind: "Payment", sort: "09:00", title: `${fmtMoney(owing(f))} due`, meta: f.description, time: "All day", place: "Fees and payments",
  }));
  return items.sort((a, b) => a.sort.localeCompare(b.sort));
}

function DaySection({ label, date, items }: { label: string; date: Date; items: Item[] }) {
  const exportable = items.filter((i) => i.start).map((i) => ({ start: i.start as Date, end: i.end ?? undefined, title: i.title, location: i.place, description: i.meta }));
  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-[16px] font-semibold text-foreground">{label}</h2>
          <p className="text-[13px] text-muted-foreground">{fmtDate(date)}</p>
        </div>
        {exportable.length > 0 && (
          <Button variant="outline" size="sm" onClick={() => downloadIcs(`mihe-${isoDateOnly(date)}.ics`, buildIcs(exportable))}>
            <CalendarPlus aria-hidden="true" /> Add to calendar
          </Button>
        )}
      </div>
      {items.length === 0 ? (
        <EmptyState icon={Clock} title="Nothing scheduled" compact>A clear day — nothing due, no classes and no payments.</EmptyState>
      ) : (
        <ul className="divide-y divide-border">
          {items.map((item) => {
            const meta = KIND[item.kind];
            const Icon = meta.icon;
            return (
              <li key={item.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand"><Icon aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-foreground">{item.title}</p>
                    <StatusChip tone={meta.tone}>{item.kind}</StatusChip>
                  </div>
                  <p className="text-[13px] text-muted-foreground">{item.meta}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-muted-foreground">
                    <span className="tnum inline-flex items-center gap-1"><Clock aria-hidden="true" className="h-3.5 w-3.5" /> {item.time}</span>
                    <span className="inline-flex items-center gap-1"><MapPin aria-hidden="true" className="h-3.5 w-3.5" /> {item.place}</span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default function TodayPage() {
  const { data } = usePortal();
  const { today, tomorrow } = useMemo(() => {
    const now = clock();
    return { today: now, tomorrow: new Date(now.getTime() + 86400000) };
  }, []);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Home" title="Today" description="Everything happening today and tomorrow — classes, deadlines, events and payments, in time order." />
      <DaySection label="Today" date={today} items={collect(data, today)} />
      <DaySection label="Tomorrow" date={tomorrow} items={collect(data, tomorrow)} />
      <p className="text-[12.5px] text-muted-foreground">Times are shown in Melbourne time. Each class shows its own room and campus on your timetable.</p>
    </div>
  );
}
