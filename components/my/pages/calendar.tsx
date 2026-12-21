"use client";
import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Download } from "lucide-react";
import { usePortal } from "@/components/my/portal-context";
import { EmptyState, PageHeader } from "@/components/my/kit";
import { Button } from "@/components/my/ui";
import { cn } from "@/lib/my/utils";
import { clock, fmtDate, fmtDayLong, fmtTime, isoDateOnly, melbAt, melbourneParts, toDate } from "@/lib/my/format";
import { buildIcs, downloadIcs } from "@/lib/my/ics";
import type { PortalData } from "@/lib/my/types";

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const LAYERS = [
  { key: "classes", label: "My classes" }, { key: "assessments", label: "Assessments" }, { key: "events", label: "MIHE events" },
  { key: "community", label: "Student association" }, { key: "wellbeing", label: "Wellbeing" }, { key: "careers", label: "Careers" },
] as const;
type LayerKey = (typeof LAYERS)[number]["key"];
const EVENT_LAYER: Record<string, LayerKey> = { Community: "community", Wellbeing: "wellbeing", Careers: "careers", "Learning support": "events", "Course advice": "events" };
type CalItem = { id: string; label: string; time: string; kind: "class" | "assessment" | "event"; start: Date; end?: Date | null; location: string };

function monthMatrix(year: number, month: number) {
  const first = new Date(Date.UTC(year, month, 1));
  const startOffset = (first.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells: (Date | null)[] = [];
  for (let i = 0; i < startOffset; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(new Date(Date.UTC(year, month, d, 2)));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function buildMonthItems(data: PortalData, year: number, month: number, layers: Record<LayerKey, boolean>) {
  const map = new Map<string, CalItem[]>();
  const push = (date: Date, item: CalItem) => {
    const key = isoDateOnly(date);
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(item);
  };
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  if (layers.classes) {
    for (let d = 1; d <= daysInMonth; d += 1) {
      const date = new Date(Date.UTC(year, month, d, 2));
      const key = isoDateOnly(date);
      const weekday = melbourneParts(date).weekday;
      const inPeriod = key >= data.period.start.slice(0, 10) && key <= data.period.end.slice(0, 10);
      if (!inPeriod) continue;
      data.classes.filter((c) => c.day === weekday).forEach((c) => push(date, {
        id: `class-${d}-${c.id}`, label: `${c.unit_code} ${c.type}`, time: c.start, kind: "class", start: melbAt(key, c.start), end: melbAt(key, c.end), location: c.room,
      }));
    }
  }
  if (layers.assessments) {
    data.assessments.filter((a) => a.status !== "marked").forEach((a) => {
      const date = toDate(a.due);
      if (date) push(date, { id: `a-${a.id}`, label: a.title, time: fmtTime(date), kind: "assessment", start: date, location: a.unit_code });
    });
  }
  data.events.forEach((e) => {
    const layer = EVENT_LAYER[e.category] || "events";
    if (!layers[layer]) return;
    const date = toDate(e.date);
    if (date) push(date, { id: `e-${e.id}`, label: e.title, time: fmtTime(date), kind: "event", start: date, end: toDate(e.end), location: e.location });
  });
  return map;
}

const KIND_CLASS = { class: "bg-brand-tint text-brand", assessment: "bg-warn-soft text-warn", event: "bg-info-soft text-info" };

export default function CalendarPage() {
  const { data } = usePortal();
  const today = useMemo(() => melbourneParts(clock()), []);
  const todayKey = useMemo(() => isoDateOnly(clock()), []);
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState(todayKey);
  const [layers, setLayers] = useState<Record<LayerKey, boolean>>({ classes: true, assessments: true, events: true, community: true, wellbeing: true, careers: true });
  const year = today.year + Math.floor((today.month - 1 + offset) / 12);
  const month = (((today.month - 1 + offset) % 12) + 12) % 12;
  const cells = useMemo(() => monthMatrix(year, month), [year, month]);
  const items = useMemo(() => buildMonthItems(data, year, month, layers), [data, year, month, layers]);
  const selectedItems = [...(items.get(selected) || [])].sort((a, b) => (a.start.getTime() - b.start.getTime()));
  const monthExport = useMemo(() => {
    const all: { start: Date; end?: Date; title: string; location: string }[] = [];
    items.forEach((list) => list.forEach((i) => all.push({ start: i.start, end: i.end ?? undefined, title: i.label, location: i.location })));
    return all;
  }, [items]);
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Home" title="Calendar" description="Classes, assessment deadlines and events, in Melbourne time."
        actions={<Button variant="outline" onClick={() => downloadIcs(`mihe-${year}-${month + 1}.ics`, buildIcs(monthExport, "My MIHE"))} disabled={!monthExport.length}><Download aria-hidden="true" /> Export .ics</Button>} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setOffset((o) => o - 1)} aria-label="Previous month"><ChevronLeft aria-hidden="true" /></Button>
          <p className="min-w-[170px] text-center font-heading text-[16px] font-semibold text-foreground" aria-live="polite">{MONTH_NAMES[month]} {year}</p>
          <Button variant="outline" size="icon" onClick={() => setOffset((o) => o + 1)} aria-label="Next month"><ChevronRight aria-hidden="true" /></Button>
          <Button variant="ghost" size="sm" onClick={() => { setOffset(0); setSelected(todayKey); }}>Today</Button>
        </div>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Calendar layers">
        {LAYERS.map((l) => (
          <label key={l.key} className="inline-flex items-center gap-2 text-[13px] text-muted-foreground">
            <input type="checkbox" checked={layers[l.key]} onChange={(e) => setLayers((prev) => ({ ...prev, [l.key]: e.target.checked }))} className="h-4 w-4 rounded border-border accent-[var(--p-brand)]" />
            {l.label}
          </label>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <div className="grid grid-cols-7 border-b border-border bg-muted/50 text-[11.5px] font-semibold uppercase tracking-wide text-muted-foreground">
            {DAY_NAMES.map((d) => <div key={d} className="px-2 py-2 text-center">{d}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {cells.map((date, index) => {
              if (!date) return <div key={`empty-${index}`} className="min-h-[84px] border-b border-r border-border bg-muted/20" />;
              const key = isoDateOnly(date);
              const dayItems = items.get(key) || [];
              const isToday = key === todayKey;
              return (
                <button key={key} type="button" onClick={() => setSelected(key)} aria-pressed={selected === key} aria-label={`${fmtDayLong(date)}, ${dayItems.length} items`}
                  className={cn("min-h-[84px] border-b border-r border-border p-1.5 text-left transition-colors hover:bg-muted/40", selected === key && "bg-brand-tint")}>
                  <span className={cn("tnum inline-flex h-6 w-6 items-center justify-center rounded-full text-[12.5px] font-semibold", isToday ? "bg-brand text-white" : "text-foreground")}>{melbourneParts(date).day}</span>
                  <span className="mt-1 flex flex-col gap-1">
                    {dayItems.slice(0, 2).map((i) => <span key={i.id} className={cn("truncate rounded px-1 py-0.5 text-[10.5px] font-medium", KIND_CLASS[i.kind])}>{i.label}</span>)}
                    {dayItems.length > 2 && <span className="text-[10.5px] font-semibold text-muted-foreground">+{dayItems.length - 2} more</span>}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
        <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
          <h2 className="font-heading text-[15px] font-semibold text-foreground">{fmtDayLong(melbAt(selected, "12:00"))}</h2>
          <p className="mb-3 text-[12.5px] text-muted-foreground">{fmtDate(melbAt(selected, "12:00"))}</p>
          {selectedItems.length === 0 ? (
            <EmptyState icon={CalendarDays} title="Nothing on this day" compact>Choose another day, or turn on more calendar layers.</EmptyState>
          ) : (
            <ul className="space-y-3">
              {selectedItems.map((i) => (
                <li key={i.id} className="border-l-2 border-brand pl-3">
                  <p className="text-[13.5px] font-medium text-foreground">{i.label}</p>
                  <p className="text-[12.5px] text-muted-foreground">{i.time} · {i.location}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
