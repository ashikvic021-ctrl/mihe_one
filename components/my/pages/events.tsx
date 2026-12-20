"use client";
import { useMemo, useState } from "react";
import { CalendarPlus, MapPin, PartyPopper, Users } from "lucide-react";
import { usePortal } from "@/components/my/portal-context";
import { EmptyState, PageHeader, StatusChip } from "@/components/my/kit";
import { Button } from "@/components/my/ui";
import { cn } from "@/lib/my/utils";
import { fmtDate, fmtMonth, fmtTime, melbourneParts, toDate } from "@/lib/my/format";
import { buildIcs, downloadIcs } from "@/lib/my/ics";

export default function EventsPage() {
  const { data, actions } = usePortal();
  const [category, setCategory] = useState("all");
  const events = useMemo(() => [...data.events].sort((a, b) => a.date.localeCompare(b.date)), [data.events]);
  const categories = ["all", ...new Set(events.map((e) => e.category))];
  const list = events.filter((e) => category === "all" || e.category === category);
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Campus life" title="Events" description="What's on at Preston and the City campus, plus online sessions." />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter events">
        {categories.map((c) => (
          <button key={c} type="button" onClick={() => setCategory(c)} aria-pressed={category === c}
            className={cn("rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors", category === c ? "border-brand bg-brand text-white" : "border-border bg-card text-muted-foreground hover:text-foreground")}>
            {c === "all" ? "All events" : c}
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <EmptyState icon={PartyPopper} title="No events in this category">Try another category, or check back soon.</EmptyState>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {list.map((e) => {
            const date = toDate(e.date);
            const full = e.going >= e.capacity && !e.rsvp;
            const percent = Math.min(100, Math.round((e.going / e.capacity) * 100));
            return (
              <li key={e.id} className="flex flex-col rounded-2xl border border-border bg-card p-5 shadow-card">
                <div className="flex gap-4">
                  <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-brand-tint text-brand">
                    <span className="tnum text-[18px] font-bold leading-none">{date ? melbourneParts(date).day : "—"}</span>
                    <span className="text-[10.5px] font-semibold uppercase">{fmtMonth(date)}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <StatusChip tone="info">{e.category}</StatusChip>
                      {e.rsvp && (e.waitlisted ? <StatusChip tone="warn">On the waitlist</StatusChip> : <StatusChip tone="good">You&apos;re going</StatusChip>)}
                    </div>
                    <h2 className="font-heading text-[15px] font-semibold leading-snug text-foreground">{e.title}</h2>
                    <p className="mt-1 text-[12.5px] text-muted-foreground">{e.description}</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-muted-foreground">
                  <span>{fmtDate(e.date)} · {fmtTime(e.date)}</span>
                  <span className="inline-flex items-center gap-1"><MapPin aria-hidden="true" className="h-3.5 w-3.5" /> {e.location}</span>
                  <span className="inline-flex items-center gap-1"><Users aria-hidden="true" className="h-3.5 w-3.5" /> {e.going} of {e.capacity}</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className={cn("h-full rounded-full", full ? "bg-danger" : "bg-brand")} style={{ width: `${percent}%` }} />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" variant={e.rsvp ? "outline" : "default"} onClick={() => actions.rsvpEvent(e.id)}>{e.rsvp ? (e.waitlisted ? "Leave waitlist" : "Cancel RSVP") : full ? "Join waitlist" : "RSVP"}</Button>
                  <Button size="sm" variant="ghost" onClick={() => downloadIcs(`mihe-event-${e.id}.ics`, buildIcs([{ title: e.title, start: e.date, end: e.end, location: e.location, description: e.description }]))}>
                    <CalendarPlus aria-hidden="true" /> Add to calendar
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-[12.5px] text-muted-foreground">Full events offer a waitlist place. Your RSVPs also appear on your calendar.</p>
    </div>
  );
}
