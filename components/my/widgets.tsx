"use client";
import { useState } from "react";
import Link from "next/link";
import {
  AlarmClock, Angry, ArrowRight, ArrowUp, ArrowUpRight, Award, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Contact, DoorOpen, Frown, GraduationCap, Laugh,
  ListChecks, MapPin, Megaphone, Meh, MessageSquare, PartyPopper, Plus, Smile, Users, Wallet,
} from "lucide-react";
import { usePortal, useUi } from "@/components/my/portal-context";
import { EmptyState, MiniBars } from "@/components/my/kit";
import { Checkbox } from "@/components/my/ui";
import { cn } from "@/lib/my/utils";
import { LMS_URL } from "@/lib/my/config";
import { classesOnDay, feeTotals, nextAssessmentFor, owing, unitMarkSoFar } from "@/lib/my/derive";
import { ageLabel, clock, countdownLabel, daysUntil, fmtDate, fmtDateShort, fmtMoney, fmtTime, initials, melbourneParts, toDate } from "@/lib/my/format";

const time = (v: string) => toDate(v)?.getTime() ?? 0;
const MoreLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Link href={href} className="mt-2.5 inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand hover:underline">
    {children} <ArrowRight className="h-3 w-3" aria-hidden="true" />
  </Link>
);

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];

function ThisWeekWidget() {
  const { data } = usePortal();
  const todayKey = melbourneParts(clock()).weekday;
  const [day, setDay] = useState(DAYS.includes(todayKey) ? todayKey : "Mon");
  const [offset, setOffset] = useState(0);
  const list = classesOnDay(data.classes, day);
  const weekLabel = offset === 0 ? "This week" : offset === 1 ? "Next week" : offset === -1 ? "Last week" : offset > 0 ? `In ${offset} weeks` : `${-offset} weeks ago`;
  const navBtn = "flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground";
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-[11.5px] font-semibold text-muted-foreground">{weekLabel}</p>
        <div className="flex items-center gap-0.5">
          <button type="button" onClick={() => setOffset((o) => o - 1)} className={navBtn} aria-label="Previous week"><ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" /></button>
          <button type="button" onClick={() => setOffset((o) => o + 1)} className={navBtn} aria-label="Next week"><ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /></button>
        </div>
      </div>
      <div className="mb-3 grid grid-cols-5 gap-1">
        {DAYS.map((d) => {
          const count = classesOnDay(data.classes, d).length;
          const active = d === day;
          return (
            <button key={d} type="button" onClick={() => setDay(d)} aria-pressed={active}
              className={cn("flex flex-col items-center gap-1 rounded-lg py-1.5 text-[11.5px] font-semibold transition-colors", active ? "bg-brand text-white" : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground")}>
              {d}
              <span className={cn("h-1 w-1 rounded-full", count ? (active ? "bg-white" : "bg-brand") : "bg-transparent")} />
            </button>
          );
        })}
      </div>
      {list.length === 0 ? (
        <EmptyState icon={CalendarDays} title={`No classes on ${day}`} compact>Use the day strip to check another day.</EmptyState>
      ) : (
        <ul className="space-y-1.5">
          {list.map((c) => (
            <li key={c.id} className="flex gap-2.5 rounded-lg px-1 py-1.5">
              <span className="tnum w-[52px] shrink-0 pt-0.5 text-[11.5px] font-semibold text-muted-foreground">{c.start}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[12.5px] font-semibold leading-snug text-foreground">{c.unit_code} {c.type}</span>
                <span className="mt-0.5 flex items-center gap-1 text-[11.5px] text-muted-foreground"><MapPin className="h-3 w-3" aria-hidden="true" /> {c.room} · until {c.end}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <MoreLink href="/me/timetable">Full timetable</MoreLink>
    </div>
  );
}

const UNIT_TABS = ["Units", "Assessments", "Announcements"];

function MyUnitsWidget() {
  const { data } = usePortal();
  const [tab, setTab] = useState("Units");
  const enrolled = data.units.filter((u) => u.status === "enrolled");
  const assessments = data.assessments.filter((a) => enrolled.some((u) => u.code === a.unit_code) && a.status !== "marked").sort((a, b) => time(a.due) - time(b.due));
  const unitNews = data.announcements.filter((a) => a.source_type === "unit").slice(0, 3);
  return (
    <div>
      <div role="tablist" aria-label="Unit views" className="mb-3 flex items-center gap-1 border-b border-border pb-1.5">
        {UNIT_TABS.map((t) => (
          <button key={t} role="tab" type="button" aria-selected={tab === t} onClick={() => setTab(t)}
            className={cn("rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-colors", tab === t ? "bg-brand-tint text-brand" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>{t}</button>
        ))}
      </div>
      {tab === "Units" && (
        enrolled.length === 0 ? (
          <EmptyState icon={GraduationCap} title="No current units" compact>Enrol for next period from Enrolment.</EmptyState>
        ) : (
          <ul className="space-y-2.5">
            {enrolled.map((u) => {
              const mark = unitMarkSoFar(data.assessments, u.code);
              const next = nextAssessmentFor(data.assessments, u.code);
              return (
                <li key={u.code}>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-[12.5px] font-semibold text-foreground">{u.code} <span className="font-normal text-muted-foreground">{u.title}</span></p>
                    <span className="tnum shrink-0 text-[12px] font-bold text-foreground">{mark === null ? "—" : `${mark}%`}</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-brand" style={{ width: `${mark ?? 0}%` }} /></div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <p className="truncate text-[11px] text-muted-foreground">{next ? `Next: ${next.title} · ${fmtDateShort(next.due)}` : "No assessments left"}</p>
                    <a href={u.lms_url || LMS_URL} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-brand hover:underline">
                      LMS <ArrowUpRight className="h-3 w-3" aria-hidden="true" /><span className="sr-only"> for {u.code} (opens in a new tab)</span>
                    </a>
                  </div>
                </li>
              );
            })}
          </ul>
        )
      )}
      {tab === "Assessments" && (
        <ul className="space-y-2">
          {assessments.slice(0, 4).map((a) => (
            <li key={a.id} className="flex items-start justify-between gap-2">
              <span className="min-w-0">
                <span className="block truncate text-[12.5px] font-semibold text-foreground">{a.title}</span>
                <span className="block text-[11px] text-muted-foreground">{a.unit_code} · {a.weight}%</span>
              </span>
              <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10.5px] font-semibold text-muted-foreground">{countdownLabel(a.due)}</span>
            </li>
          ))}
          {assessments.length === 0 && <EmptyState icon={GraduationCap} title="No assessments left" compact>Everything for this period has been marked.</EmptyState>}
        </ul>
      )}
      {tab === "Announcements" && (
        <ul className="space-y-2">
          {unitNews.map((a) => (
            <li key={a.id}>
              <p className="truncate text-[12.5px] font-semibold text-foreground">{a.title}</p>
              <p className="text-[11px] text-muted-foreground">{a.source}</p>
            </li>
          ))}
          {unitNews.length === 0 && <EmptyState icon={GraduationCap} title="No unit announcements" compact>Unit notices will appear here.</EmptyState>}
        </ul>
      )}
    </div>
  );
}

function DeadlinesWidget() {
  const { data } = usePortal();
  const items = data.assessments.filter((a) => (a.status === "due" || a.status === "upcoming") && (daysUntil(a.due) ?? 99) <= 14).sort((a, b) => time(a.due) - time(b.due));
  if (items.length === 0) {
    return <EmptyState icon={AlarmClock} title="Nothing due in 14 days" compact>Your next assessments are further out. Use the calendar to plan ahead.</EmptyState>;
  }
  return (
    <div>
      <ul className="space-y-2">
        {items.map((a) => {
          const days = daysUntil(a.due) ?? 99;
          const tone = days <= 2 ? "bg-danger-soft text-danger" : days <= 7 ? "bg-warn-soft text-warn" : "bg-muted text-muted-foreground";
          return (
            <li key={a.id} className="flex items-start justify-between gap-2">
              <span className="min-w-0">
                <span className="block truncate text-[12.5px] font-semibold leading-snug text-foreground">{a.title}</span>
                <span className="mt-0.5 block text-[11px] text-muted-foreground">{a.unit_code} · {a.weight}% · due {fmtDateShort(a.due)}</span>
              </span>
              <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold", tone)}>{countdownLabel(a.due)}</span>
            </li>
          );
        })}
      </ul>
      <MoreLink href="/me/assessments">All assessments</MoreLink>
    </div>
  );
}

function TasksWidget() {
  const { data, actions } = usePortal();
  const [title, setTitle] = useState("");
  const now = clock().getTime();
  const open = data.tasks.filter((t) => t.status !== "completed").sort((a, b) => Number(b.mandatory) - Number(a.mandatory) || time(a.due) - time(b.due)).slice(0, 4);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    actions.addTask(title.trim());
    setTitle("");
  };
  return (
    <div>
      {open.length === 0 ? (
        <EmptyState icon={ListChecks} title="All done" compact>You have no open tasks. Add your own below.</EmptyState>
      ) : (
        <ul className="space-y-2">
          {open.map((t) => {
            const overdue = time(t.due) < now;
            return (
              <li key={t.id} className="flex items-start gap-2">
                {t.action_kind ? (
                  <span className="mt-0.5 h-4 w-4 shrink-0 rounded border border-dashed border-warn" aria-hidden="true" />
                ) : (
                  <Checkbox id={`w-task-${t.id}`} checked={false} onCheckedChange={() => actions.toggleTask(t.id)} className="mt-0.5" aria-label={`Mark ${t.title} complete`} />
                )}
                <label htmlFor={t.action_kind ? undefined : `w-task-${t.id}`} className={cn("min-w-0 flex-1", !t.action_kind && "cursor-pointer")}>
                  <span className="block text-[12.5px] font-medium leading-snug text-foreground">{t.title}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-1">
                    {t.mandatory && <span className="rounded-full bg-warn-soft px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-warn">Mandatory</span>}
                    <span className={cn("text-[10.5px] font-medium", overdue ? "text-danger" : "text-muted-foreground")}>{countdownLabel(t.due)}</span>
                    {t.action_kind && t.cta_path && <Link href={t.cta_path} className="text-[10.5px] font-semibold text-brand hover:underline">{t.cta_label || "Open"}</Link>}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
      <form onSubmit={submit} className="mt-3 flex items-center gap-1.5">
        <label htmlFor="new-task" className="sr-only">Add a personal task</label>
        <input id="new-task" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a personal task" maxLength={200}
          className="h-8 min-w-0 flex-1 rounded-full border border-border bg-background px-3 text-[12px] outline-none focus-visible:border-brand" />
        <button type="submit" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-white transition-transform hover:scale-105" aria-label="Add task">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </form>
      <MoreLink href="/me/tasks">Open all tasks</MoreLink>
    </div>
  );
}

function FeesWidget() {
  const { data } = usePortal();
  const totals = feeTotals(data.fees);
  const upcoming = data.fees.filter((f) => f.status !== "paid").sort((a, b) => time(a.due) - time(b.due));
  if (totals.outstanding === 0) {
    return <EmptyState icon={Wallet} title="Nothing outstanding" compact>Your account is paid up to date. Receipts are under Documents.</EmptyState>;
  }
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Total outstanding</p>
      <p className="tnum mt-0.5 font-heading text-[22px] font-semibold leading-none text-foreground">{fmtMoney(totals.outstanding)}</p>
      {totals.overdue > 0 && <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-danger-soft px-2 py-0.5 text-[11px] font-bold text-danger">{fmtMoney(totals.overdue)} overdue</p>}
      <ol className="mt-3 space-y-2 border-l border-border pl-3">
        {upcoming.map((f) => (
          <li key={f.id} className="relative">
            <span className={cn("absolute -left-[17px] top-1.5 h-2 w-2 rounded-full", f.status === "overdue" ? "bg-danger" : "bg-brand")} aria-hidden="true" />
            <p className="text-[12px] font-medium leading-snug text-foreground">{f.description}</p>
            <p className="tnum text-[11px] text-muted-foreground">{fmtMoney(owing(f))} · due {fmtDateShort(f.due)}</p>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex items-center gap-2">
        <Link href="/me/fees" className="inline-flex h-8 items-center rounded-full bg-brand px-3 text-[12px] font-semibold text-white transition-colors hover:bg-brand-hover">Pay now</Link>
        <Link href="/me/fees" className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand hover:underline">Statement <ArrowRight className="h-3 w-3" aria-hidden="true" /></Link>
      </div>
    </div>
  );
}

function AnnouncementsWidget() {
  const { data, actions } = usePortal();
  const [openId, setOpenId] = useState<string | null>(null);
  const items = [...data.announcements].sort((a, b) => time(b.date) - time(a.date)).slice(0, 4);
  const unread = data.announcements.filter((a) => !a.read).length;
  if (items.length === 0) {
    return <EmptyState icon={Megaphone} title="No announcements" compact>Notices from MIHE, your units and communities will appear here.</EmptyState>;
  }
  return (
    <div>
      <ul className="-mx-1 divide-y divide-border">
        {items.map((a) => {
          const open = openId === a.id;
          return (
            <li key={a.id}>
              <button type="button" onClick={() => { setOpenId(open ? null : a.id); if (!a.read) actions.markAnnouncementRead(a.id); }} aria-expanded={open} className="flex w-full items-start gap-2 px-1 py-2 text-left">
                <span className="mt-1.5 shrink-0" aria-hidden="true"><span className={cn("block h-1.5 w-1.5 rounded-full", a.read ? "bg-transparent" : "bg-brand")} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] font-semibold leading-snug text-foreground">{a.title}</span>
                  <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">{a.source} · {ageLabel(a.date)}{!a.read && <span className="sr-only"> · unread</span>}</span>
                  {open && <span className="mt-1.5 block text-[12px] leading-relaxed text-muted-foreground">{a.body}</span>}
                </span>
                <ChevronDown className={cn("mt-1 h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
      <MoreLink href="/me/announcements">{`View all${unread > 0 ? ` · ${unread} unread` : ""}`}</MoreLink>
    </div>
  );
}

function ResultsWidget() {
  const { data } = usePortal();
  const periods = data.student.gpa_by_period;
  const lastPeriod = data.units.filter((u) => u.status === "passed").sort((a, b) => b.year - a.year || b.period - a.period).slice(0, 3);
  if (periods.length === 0) {
    return <EmptyState icon={Award} title="No results yet" compact>Your grades appear after your first study period is finalised.</EmptyState>;
  }
  return (
    <div>
      <ul className="space-y-1.5">
        {lastPeriod.map((u) => (
          <li key={u.code} className="flex items-center justify-between gap-2">
            <span className="min-w-0 truncate text-[12px] font-medium text-foreground">{u.code} <span className="font-normal text-muted-foreground">{u.title}</span></span>
            <span className="flex shrink-0 items-center gap-1.5">
              <span className="tnum text-[11.5px] text-muted-foreground">{u.mark}</span>
              <span className="rounded-md bg-good-soft px-1.5 py-0.5 text-[10.5px] font-bold text-good">{u.grade}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-2"><MiniBars data={periods.map((p) => ({ label: p.period, value: p.gpa }))} label="GPA by period" /></div>
      <MoreLink href="/me/results">Open results</MoreLink>
    </div>
  );
}

const SPACE_FILTERS = ["All", "Bookable", "Quiet", "Computers"];

function StudySpacesWidget() {
  const { data, actions } = usePortal();
  const [filter, setFilter] = useState("All");
  const list = data.studySpaces.filter((s) => (filter === "Bookable" ? s.bookable : filter === "Quiet" ? s.quiet : filter === "Computers" ? s.computers : true)).slice(0, 3);
  return (
    <div>
      <div className="mb-2.5 flex flex-wrap gap-1">
        {SPACE_FILTERS.map((f) => (
          <button key={f} type="button" onClick={() => setFilter(f)} aria-pressed={filter === f}
            className={cn("rounded-full border px-2 py-0.5 text-[10.5px] font-semibold transition-colors", filter === f ? "border-brand bg-brand text-white" : "border-border text-muted-foreground hover:text-foreground")}>{f}</button>
        ))}
      </div>
      {list.length === 0 ? (
        <EmptyState icon={DoorOpen} title="No rooms match" compact>Try a different filter.</EmptyState>
      ) : (
        <ul className="space-y-2.5">
          {list.map((s) => {
            const free = s.seats - s.occupied;
            const pct = Math.round((s.occupied / Math.max(1, s.seats)) * 100);
            const tone = pct >= 90 ? "bg-danger" : pct >= 70 ? "bg-warn" : "bg-good";
            return (
              <li key={s.id}>
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate text-[12px] font-semibold text-foreground">{s.name}</p>
                  <span className="tnum shrink-0 text-[10.5px] font-semibold text-muted-foreground">{free > 0 ? `${free} free` : "Full"}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted"><div className={cn("h-full rounded-full", tone)} style={{ width: `${pct}%` }} /></div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="text-[10.5px] text-muted-foreground">{s.campus} · {pct}% full</span>
                  {s.bookable ? (
                    <button type="button" onClick={() => actions.bookStudySpace(s.id)} aria-pressed={Boolean(s.booked)}
                      className={cn("rounded-full border px-2 py-0.5 text-[10.5px] font-semibold transition-colors", s.booked ? "border-good/40 bg-good-soft text-good" : "border-border text-brand hover:border-brand/50 hover:bg-brand-tint")}>
                      {s.booked ? "Booked" : "Book"}<span className="sr-only"> {s.name}</span>
                    </button>
                  ) : (
                    <span className="text-[10.5px] text-muted-foreground">Drop in</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <MoreLink href="/me/study-spaces">All study spaces</MoreLink>
    </div>
  );
}

function EventsWidget() {
  const { data, actions } = usePortal();
  const cutoff = clock().getTime() - 86400000;
  const items = data.events.filter((e) => time(e.date) >= cutoff).sort((a, b) => time(a.date) - time(b.date)).slice(0, 3);
  if (items.length === 0) {
    return <EmptyState icon={PartyPopper} title="No upcoming events" compact>New events appear here as they&apos;re published.</EmptyState>;
  }
  return (
    <div>
      <ul className="space-y-2.5">
        {items.map((e) => {
          const d = toDate(e.date);
          const full = e.going >= e.capacity && !e.rsvp;
          return (
            <li key={e.id} className="flex items-start gap-2.5">
              <span className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-lg bg-brand-tint text-brand" aria-hidden="true">
                <span className="text-[9px] font-bold uppercase leading-none">{d ? new Intl.DateTimeFormat("en-AU", { month: "short", timeZone: "Australia/Melbourne" }).format(d) : ""}</span>
                <span className="tnum text-[13px] font-bold leading-tight">{d ? melbourneParts(d).day : ""}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[12.5px] font-semibold leading-snug text-foreground">{e.title}</span>
                <span className="block text-[10.5px] text-muted-foreground">{d ? `${fmtDateShort(d)}, ${fmtTime(d)}` : ""} · {e.category}</span>
              </span>
              <button type="button" onClick={() => actions.rsvpEvent(e.id)} aria-pressed={e.rsvp}
                className={cn("shrink-0 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold transition-colors", e.rsvp ? (e.waitlisted ? "border-warn/40 bg-warn-soft text-warn" : "border-good/40 bg-good-soft text-good") : "border-border text-muted-foreground hover:border-brand/50 hover:text-brand")}>
                {e.rsvp ? (e.waitlisted ? "Waitlisted" : <span className="inline-flex items-center gap-0.5"><Check className="h-2.5 w-2.5" aria-hidden="true" /> Going</span>) : full ? "Waitlist" : "RSVP"}
                <span className="sr-only"> for {e.title}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <MoreLink href="/me/events">All events</MoreLink>
    </div>
  );
}

function CommunitiesWidget() {
  const { data, actions } = usePortal();
  const joined = data.communities.filter((c) => c.joined).slice(0, 3);
  const suggestions = data.communities.filter((c) => !c.joined).slice(0, 2);
  if (data.communities.length === 0) {
    return <EmptyState icon={Users} title="No communities yet" compact>Join a community to meet students in your course.</EmptyState>;
  }
  return (
    <div>
      <ul className="space-y-1.5">
        {joined.map((c) => (
          <li key={c.id}>
            <Link href="/me/communities" className="flex items-center gap-2 rounded-lg px-1 py-1 hover:bg-muted/60">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-brand-tint text-[10px] font-bold text-brand" aria-hidden="true">{c.name.slice(0, 2).toUpperCase()}</span>
              <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-foreground">{c.name}</span>
              {c.unread > 0 && <span className="tnum shrink-0 rounded-full bg-brand px-1.5 py-0.5 text-[10px] font-bold text-white">{c.unread}<span className="sr-only"> new posts</span></span>}
            </Link>
          </li>
        ))}
      </ul>
      {suggestions.length > 0 && (
        <>
          <p className="mb-1 mt-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Suggested</p>
          <ul className="space-y-1.5">
            {suggestions.map((c) => (
              <li key={c.id} className="flex items-center gap-2 px-1">
                <span className="min-w-0 flex-1 truncate text-[12px] text-muted-foreground">{c.name}</span>
                <button type="button" onClick={() => actions.joinCommunity(c.id)} className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-border px-2 py-0.5 text-[10.5px] font-semibold text-brand transition-colors hover:border-brand/50 hover:bg-brand-tint">
                  <Plus className="h-2.5 w-2.5" aria-hidden="true" /> Join<span className="sr-only"> {c.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <MoreLink href="/me/communities">All communities</MoreLink>
    </div>
  );
}

export const MOODS = [
  { value: 5, icon: Laugh, label: "Great" },
  { value: 4, icon: Smile, label: "Good" },
  { value: 3, icon: Meh, label: "Okay" },
  { value: 2, icon: Frown, label: "Low" },
  { value: 1, icon: Angry, label: "Struggling" },
];

function WellbeingWidget() {
  const { data, actions } = usePortal();
  const checkins = data.wellbeing;
  const latest = checkins[0];
  const lowTwice = checkins.length >= 2 && checkins[0].mood <= 2 && checkins[1].mood <= 2;
  return (
    <div>
      <p className="text-[12px] leading-relaxed text-muted-foreground">{latest ? "How are you feeling now?" : "A private check-in. Only you and the wellbeing team can see it."}</p>
      <div className="mt-2.5 flex items-center justify-between gap-1">
        {MOODS.map((m) => {
          const Icon = m.icon;
          const selected = latest?.mood === m.value;
          return (
            <button key={m.value} type="button" onClick={() => actions.checkInWellbeing(m.value)} aria-label={m.label} aria-pressed={selected}
              className={cn("flex flex-1 flex-col items-center gap-1 rounded-xl border py-2 transition-colors", selected ? "border-brand bg-brand-tint text-brand" : "border-border text-muted-foreground hover:border-brand/40 hover:text-foreground")}>
              <Icon className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
              <span className="text-[9.5px] font-semibold">{m.label}</span>
            </button>
          );
        })}
      </div>
      {latest && <p className="mt-2.5 text-[11.5px] text-muted-foreground">Saved privately. Last check-in: {MOODS.find((m) => m.value === latest.mood)?.label.toLowerCase()}.</p>}
      {lowTwice && (
        <div className="mt-2.5 rounded-xl bg-info-soft px-3 py-2 text-[11.5px] leading-relaxed text-info">
          Two low check-ins in a row. <Link href="/me/wellbeing" className="font-semibold underline">Book a free counselling appointment</Link>. It&apos;s confidential.
        </div>
      )}
    </div>
  );
}

function DigitalIdWidget() {
  const { data } = usePortal();
  const { open } = useUi();
  const s = data.student;
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="navy-band flex-1 overflow-hidden rounded-xl p-3 text-white">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15 text-[11.5px] font-bold" aria-hidden="true">{initials(s.full_name)}</span>
          <div className="min-w-0">
            <p className="truncate font-heading text-[14px] font-semibold leading-tight">{s.full_name}</p>
            <p className="tnum text-[10.5px] text-white/75">{s.student_id} · {s.course_code}</p>
          </div>
          <span className="ml-auto hidden shrink-0 rounded bg-white/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white/85 sm:block">Student</span>
        </div>
        <div className="mt-2.5 flex items-center justify-between border-t border-white/15 pt-2 text-[10px] text-white/75">
          <span>Expires {fmtDate(data.courseEnd)}</span>
          <span>{s.campus}</span>
        </div>
      </div>
      <button type="button" onClick={() => open("id")} className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full bg-brand px-3 text-[12px] font-semibold text-white transition-colors hover:bg-brand-hover">
        <Contact className="h-3.5 w-3.5" aria-hidden="true" /> Open digital ID
      </button>
    </div>
  );
}

const ASK_SUGGESTIONS = ["When is my next class?", "How much do I owe?", "What's due next?"];

function AskMiheWidget() {
  const { ask } = useUi();
  const [value, setValue] = useState("");
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = value.trim();
    if (!q) return;
    ask(q);
    setValue("");
  };
  return (
    <div>
      <p className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground"><MessageSquare className="h-3.5 w-3.5" aria-hidden="true" /> Answers from your own record. Staff make all official decisions.</p>
      <form onSubmit={submit} className="mt-2.5 flex items-center gap-1.5">
        <label htmlFor="ask-widget" className="sr-only">Ask anything about your studies</label>
        <input id="ask-widget" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Ask anything about your studies…" maxLength={300}
          className="h-9 min-w-0 flex-1 rounded-full border border-border bg-background px-3.5 text-[12.5px] outline-none focus-visible:border-brand" />
        <button type="submit" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-white transition-transform hover:scale-105" aria-label="Ask MIHE"><ArrowUp className="h-4 w-4" aria-hidden="true" /></button>
      </form>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {ASK_SUGGESTIONS.map((s) => (
          <button key={s} type="button" onClick={() => ask(s)} className="rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-brand/50 hover:text-brand">{s}</button>
        ))}
      </div>
    </div>
  );
}

export const RENDERERS: Record<string, () => React.ReactNode> = {
  this_week: ThisWeekWidget,
  my_units: MyUnitsWidget,
  deadlines: DeadlinesWidget,
  tasks: TasksWidget,
  fees: FeesWidget,
  announcements: AnnouncementsWidget,
  results: ResultsWidget,
  study_spaces: StudySpacesWidget,
  events: EventsWidget,
  communities: CommunitiesWidget,
  wellbeing: WellbeingWidget,
  digital_id: DigitalIdWidget,
  ask_mihe: AskMiheWidget,
};
