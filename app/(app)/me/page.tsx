import { requestTime } from "@/lib/format";
import Link from "next/link";
import {
  AlertTriangle, BookOpen, CalendarClock, CalendarDays, ChartColumn, CircleCheck, ClipboardList, CreditCard, GraduationCap, HeartHandshake, IdCard, LifeBuoy,
  Megaphone, Ticket, Wallet,
} from "lucide-react";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { getPortal } from "@/lib/services/portal";
import { ActionForm, Submit } from "@/components/action-form";
import { studentTaskAction } from "@/app/actions";
import { cx, panelClass } from "@/components/ui";
import { BarChart, Meter } from "@/components/charts";
import { CountUp } from "@/components/motion";
import { Chip, KIND_LABEL, ProgressRing, SHORT_DAYS, Widget, dueLabel, daysUntil, greeting } from "@/components/portal";
import { CustomiseDashboard, DigitalId, MoodCheckin, WidgetSlot, type WidgetInfo } from "@/components/portal-client";
import { aud, day, relative, when } from "@/lib/format";
import { inWords, minutesUntilClass, todayWeekday } from "@/lib/portal-time";

export const metadata = { title: "My MIHE" };

const WIDGETS: WidgetInfo[] = [
  { id: "week", title: "This week", description: "Your classes for the week.", required: true },
  { id: "units", title: "My units", description: "Marks so far and the next assessment for each unit.", required: true },
  { id: "deadlines", title: "Deadlines", description: "Assessments due in the next 14 days." },
  { id: "tasks", title: "My tasks", description: "Things to do, with mandatory ones first." },
  { id: "fees", title: "Fees", description: "What you owe and when it is due." },
  { id: "news", title: "Announcements", description: "The latest news from MIHE and your units." },
  { id: "results", title: "Results", description: "Your GPA by trimester." },
  { id: "events", title: "Events for you", description: "Upcoming events on campus." },
  { id: "wellbeing", title: "Wellbeing check-in", description: "A private one-tap mood check." },
  { id: "id", title: "Digital ID", description: "Your student card and event pass." },
  { id: "help", title: "Ask MIHE", description: "Get help from Student Services." },
];

/** The My MIHE dashboard: what to do next, and whether the student is on track, at a glance. */
export default async function MyMihe() {
  const user = await requirePermission("self.portal");
  if (!user.student_id) redirect("/");
  const p = await getPortal(user);
  const s = p.student;
  const first = s.full_name.split(" ")[0];
  const now = requestTime();

  // Next up: the next class, the next assessment and the next payment, in time order.
  const nextClass = p.activities.filter((a) => a.mine).map((a) => ({ a, mins: minutesUntilClass(a.weekday, a.starts) })).sort((x, y) => x.mins - y.mins)[0];
  const upcoming = p.assessments.filter((a) => a.mark === null && new Date(a.due_at).getTime() > now);
  const nextUp = [
    nextClass && { key: "class", at: now + nextClass.mins * 60000, icon: <CalendarClock />, title: `${nextClass.a.unit_code} ${KIND_LABEL[nextClass.a.kind]}`, meta: `${SHORT_DAYS[nextClass.a.weekday]} ${nextClass.a.starts} · ${nextClass.a.room} · ${inWords(nextClass.mins)}`, href: "/me/timetable", cta: "Timetable" },
    upcoming[0] && { key: "due", at: new Date(upcoming[0].due_at).getTime(), icon: <ClipboardList />, title: `${upcoming[0].unit_code} ${upcoming[0].title}`, meta: `${dueLabel(upcoming[0].due_at, now)} · worth ${upcoming[0].weight}%`, href: "/me/results", cta: "Open" },
    p.stats.nextDue && { key: "pay", at: new Date(p.stats.nextDue.due_on).getTime(), icon: <CreditCard />, title: `${aud(p.stats.nextDue.amount_cents - p.stats.nextDue.paid_cents)} instalment`, meta: `Due ${day(p.stats.nextDue.due_on)}`, href: "/me/fees", cta: "View" },
  ].filter(Boolean).sort((a, b) => a!.at - b!.at) as { key: string; icon: React.ReactNode; title: string; meta: string; href: string; cta: string }[];

  const mandatory = p.tasks.filter((t) => t.mandatory && !t.completed_at);
  const enrolled = p.plan.filter((u) => u.status === "enrolled" && u.period_id === p.period?.id);
  const dueSoon = upcoming.filter((a) => daysUntil(a.due_at, now) <= 14);
  const prevGpa = p.stats.gpaHistory.length > 1 ? p.stats.gpaHistory[p.stats.gpaHistory.length - 2].value : null;
  const lastGpa = p.stats.gpaHistory.at(-1)?.value ?? null;
  const standing = s.academic_standing === "satisfactory" ? { tone: "good" as const, label: "Good standing" } : s.academic_standing === "monitoring" ? { tone: "overdue" as const, label: "Monitoring" } : { tone: "mandatory" as const, label: "At risk" };
  const today = todayWeekday();
  const latestMood = p.checkins[0]?.mood ?? null;
  const expiry = `Dec ${new Date().getFullYear() + 1}`;

  return (
    <div className="mx-auto max-w-7xl">
      {/* Greeting band */}
      <section className="animate-page relative mb-6 overflow-hidden rounded-2xl bg-navy px-6 py-6 text-white sm:px-8 sm:py-7">
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[13.5px] font-medium text-white/70">{p.period?.label}{p.week ? ` · Week ${p.week} of 12` : ""}</p>
            <h1 className="mt-1 text-[30px] font-semibold tracking-[-0.02em] sm:text-[34px]">{greeting()}, {first}</h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[14.5px] text-white/80">
              <span>{s.programme}</span><span aria-hidden>·</span><span>{s.campus}</span><span aria-hidden>·</span><span className="font-mono text-[13px]">{s.id}</span>
              <Chip tone={standing.tone} className="ml-1">{standing.label}</Chip>
            </p>
          </div>
          <div className="flex items-center gap-2 [&_button]:border-white/25 [&_button]:bg-white/10 [&_button]:text-white [&_button:hover]:bg-white/20">
            <CustomiseDashboard widgets={WIDGETS} />
          </div>
        </div>
        <svg className="pointer-events-none absolute -right-10 -top-16 h-64 w-64 text-white/[0.06]" viewBox="0 0 200 200" aria-hidden><circle cx="100" cy="100" r="96" fill="none" stroke="currentColor" strokeWidth="26" /></svg>
      </section>

      {/* Next up */}
      <section aria-label="Next up" className="mb-6 grid gap-3 md:grid-cols-3">
        {nextUp.map((n, i) => (
          <Link key={n.key} href={n.href} className={cx(panelClass, "lift animate-rise flex items-center gap-3 p-4")} style={{ ["--i" as string]: i }}>
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-teal-soft text-teal [&>svg]:size-5" aria-hidden>{n.icon}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-[12px] font-semibold uppercase tracking-[0.06em] text-ink-4">{i === 0 ? "Next up" : "Then"}</span>
              <span className="block truncate text-[15px] font-semibold text-ink">{n.title}</span>
              <span className="block truncate text-[13px] text-ink-3">{n.meta}</span>
            </span>
            <span className="hidden text-[13px] font-medium text-teal sm:inline">{n.cta}</span>
          </Link>
        ))}
      </section>

      {/* Action centre */}
      {(mandatory.length > 0 || p.holds.length > 0) && (
        <section aria-labelledby="h-action" className="animate-rise mb-6 rounded-2xl border border-warn/40 bg-warn-bg p-5">
          <h2 id="h-action" className="mb-3 flex items-center gap-2 text-[16px] font-semibold text-warn-ink"><AlertTriangle className="size-4" aria-hidden />Needs your attention</h2>
          <ul className="space-y-2.5">
            {mandatory.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-surface px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium text-ink">{t.title}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[13px] text-ink-3">
                    <Chip tone="mandatory">Mandatory</Chip>
                    {t.due_at && <Chip tone={daysUntil(t.due_at, now) < 0 ? "overdue" : "neutral"}>{dueLabel(t.due_at, now)}</Chip>}
                    {t.blocks_enrolment && <span>Blocks enrolment for {p.next?.label ?? "next trimester"}</span>}
                  </span>
                </span>
                {t.action_kind ? (
                  <ActionForm action={studentTaskAction}>
                    <input type="hidden" name="task_id" value={t.id} /><input type="hidden" name="op" value="respond" />
                    <Submit size="sm">{t.action_label ?? "Respond"}</Submit>
                  </ActionForm>
                ) : <Link href="/me/tasks" className="text-[13.5px] font-medium text-teal">Open</Link>}
              </li>
            ))}
            {p.holds.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-surface px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium text-ink">Hold on your account: {h.reason}</span>
                  <span className="mt-0.5 block text-[13px] text-ink-3">Blocks: {h.blocks}. {h.how_to_clear}</span>
                </span>
                <Link href="/me/fees" className="text-[13.5px] font-medium text-teal">View fees</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* KPI row */}
      <section aria-label="Am I on track?" className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/me/study" className={cx(panelClass, "lift animate-rise flex items-center gap-4 p-5")} style={{ ["--i" as string]: 0 }}>
          <ProgressRing value={p.stats.unitsPassed} max={s.total_units} label={`${p.stats.unitsPassed} of ${s.total_units} units passed`}>
            <span className="text-[15px] font-semibold text-ink tabular">{Math.round((p.stats.unitsPassed / s.total_units) * 100)}%</span>
          </ProgressRing>
          <span>
            <span className="eyebrow block text-ink-4">Course progress</span>
            <span className="mt-1 block text-[22px] font-semibold text-ink tabular"><CountUp value={String(p.stats.unitsPassed)} /><span className="text-[15px] font-normal text-ink-3"> / {s.total_units} units</span></span>
            <span className="block text-[13px] text-ink-3">{enrolled.length} in progress this trimester</span>
          </span>
        </Link>
        <Link href="/me/results" className={cx(panelClass, "lift animate-rise p-5")} style={{ ["--i" as string]: 1 }}>
          <span className="eyebrow block text-ink-4">Course GPA</span>
          <span className="mt-1 block text-[28px] font-semibold text-ink tabular"><CountUp value={p.stats.gpa.toFixed(2)} /><span className="text-[15px] font-normal text-ink-3"> / 7</span></span>
          {lastGpa !== null && prevGpa !== null && (
            <span className={cx("block text-[13px]", lastGpa >= prevGpa ? "text-good" : "text-warn-ink")}>{lastGpa >= prevGpa ? "▲" : "▼"} {lastGpa.toFixed(2)} last trimester (was {prevGpa.toFixed(2)})</span>
          )}
        </Link>
        <Link href="/me/fees" className={cx(panelClass, "lift animate-rise p-5")} style={{ ["--i" as string]: 2 }}>
          <span className="eyebrow block text-ink-4">Fees outstanding</span>
          <span className="mt-1 block text-[28px] font-semibold text-ink tabular"><CountUp value={aud(p.stats.balance)} /></span>
          <span className={cx("block text-[13px]", p.stats.overdueCents > 0 ? "text-bad" : "text-ink-3")}>
            {p.stats.overdueCents > 0 ? `${aud(p.stats.overdueCents)} overdue` : p.stats.nextDue ? `Next due ${day(p.stats.nextDue.due_on)}` : "All paid"}
          </span>
        </Link>
        <Link href="/me/results" className={cx(panelClass, "lift animate-rise p-5")} style={{ ["--i" as string]: 3 }}>
          <span className="eyebrow block text-ink-4">Due in 14 days</span>
          <span className="mt-1 block text-[28px] font-semibold text-ink tabular"><CountUp value={String(dueSoon.length)} /><span className="text-[15px] font-normal text-ink-3"> assessments</span></span>
          <span className="block text-[13px] text-ink-3">{dueSoon[0] ? `First: ${dueSoon[0].unit_code} ${dueLabel(dueSoon[0].due_at, now).toLowerCase()}` : "Nothing due soon"}</span>
        </Link>
      </section>

      {/* Quick links */}
      <nav aria-label="Quick links" className="mb-7 flex flex-wrap gap-2">
        {[
          ["/me/timetable", "My timetable", <CalendarDays key="i" />], ["/me/study", "Study plan and enrolment", <GraduationCap key="i" />], ["/me/results", "Results", <ChartColumn key="i" />],
          ["/me/fees", "Fees", <Wallet key="i" />], ["/me/tasks", "Tasks", <CircleCheck key="i" />], ["/me/help#ask", "Ask for help", <LifeBuoy key="i" />],
        ].map(([href, label, icon]) => (
          <Link key={href as string} href={href as string} className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-surface px-4 text-[14px] font-medium text-ink-2 shadow-quiet transition-colors hover:border-teal hover:text-teal [&>svg]:size-4">
            {icon}{label}
          </Link>
        ))}
      </nav>

      {/* Widgets */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <WidgetSlot id="week" required className="xl:col-span-2">
          <Widget title="This week" icon={<CalendarDays />} href="/me/timetable" linkLabel="Timetable" required i={0} className="h-full">
            <div className="grid gap-2 sm:grid-cols-5">
              {[1, 2, 3, 4, 5].map((d) => {
                const classes = p.activities.filter((a) => a.mine && a.weekday === d);
                return (
                  <div key={d} className={cx("rounded-xl border p-2.5", d === today ? "border-teal bg-teal-soft/60" : "border-line")}>
                    <p className={cx("mb-1.5 text-[12.5px] font-semibold uppercase tracking-[0.06em]", d === today ? "text-teal" : "text-ink-4")}>{SHORT_DAYS[d]}{d === today ? " · today" : ""}</p>
                    {classes.length === 0 ? <p className="text-[13px] text-ink-4">No classes</p> : (
                      <ul className="space-y-1.5">
                        {classes.map((c) => (
                          <li key={c.id} className="rounded-lg bg-surface px-2 py-1.5 text-[12.5px] leading-snug shadow-quiet">
                            <span className="block font-semibold text-ink">{c.unit_code}</span>
                            <span className="block text-ink-3">{c.starts} {KIND_LABEL[c.kind]}</span>
                            <span className="block truncate text-ink-4">{c.room}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </Widget>
        </WidgetSlot>

        <WidgetSlot id="id">
          <Widget title="Digital ID" icon={<IdCard />} i={1} className="h-full">
            <DigitalId name={s.full_name} id={s.id} programme={s.programme} campus={s.campus} expires={expiry} />
          </Widget>
        </WidgetSlot>

        <WidgetSlot id="units" required>
          <Widget title="My units" icon={<BookOpen />} href="/me/results" linkLabel="Results" required i={2} className="h-full">
            <ul className="divide-y divide-line">
              {enrolled.map((u) => {
                const items = p.assessments.filter((a) => a.unit_code === u.unit_code);
                const marked = items.filter((a) => a.mark !== null);
                const sofar = marked.reduce((n, a) => n + (a.mark! * a.weight) / 100, 0);
                const weightDone = marked.reduce((n, a) => n + a.weight, 0);
                const next = items.find((a) => a.mark === null);
                return (
                  <li key={u.unit_code} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="min-w-0 truncate text-[14.5px] text-ink"><strong className="font-semibold">{u.unit_code}</strong> {u.name}</span>
                      <span className="shrink-0 text-[13px] text-ink-3 tabular">{weightDone ? `${Math.round((sofar / weightDone) * 100)}% avg` : "No marks yet"}</span>
                    </div>
                    <div className="mt-1.5"><Meter value={weightDone} max={100} label={`${u.unit_code}: ${weightDone}% of assessments marked`} /></div>
                    {next && <p className="mt-1 text-[12.5px] text-ink-3">Next: {next.title} · {dueLabel(next.due_at, now).toLowerCase()}</p>}
                  </li>
                );
              })}
            </ul>
          </Widget>
        </WidgetSlot>

        <WidgetSlot id="deadlines">
          <Widget title="Deadlines" icon={<CalendarClock />} href="/me/results" i={3} className="h-full">
            {dueSoon.length === 0 ? <p className="text-[14px] text-ink-3">Nothing due in the next 14 days.</p> : (
              <ul className="space-y-2">
                {dueSoon.map((a) => {
                  const n = daysUntil(a.due_at, now);
                  return (
                    <li key={a.id} className="flex items-center gap-3">
                      <span className={cx("grid size-11 shrink-0 place-items-center rounded-xl text-center leading-none", n <= 3 ? "bg-warn-bg text-warn-ink" : "bg-surface-2 text-ink-2")}>
                        <span><span className="block text-[16px] font-semibold tabular">{n}</span><span className="text-[10.5px]">day{n === 1 ? "" : "s"}</span></span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14.5px] font-medium text-ink">{a.title}</span>
                        <span className="block text-[13px] text-ink-3">{a.unit_code} · {a.weight}% · {when(a.due_at)}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Widget>
        </WidgetSlot>

        <WidgetSlot id="tasks">
          <Widget title="My tasks" icon={<CircleCheck />} href="/me/tasks" i={4} className="h-full">
            {p.tasks.filter((t) => !t.completed_at).length === 0 ? <p className="text-[14px] text-ink-3">You&apos;re all caught up.</p> : (
              <ul className="space-y-2">
                {p.tasks.filter((t) => !t.completed_at).slice(0, 5).map((t) => (
                  <li key={t.id} className="flex items-start gap-2.5">
                    {t.action_kind ? <span className="mt-1 size-4 shrink-0 rounded-full border-2 border-bad" aria-hidden /> : (
                      <ActionForm action={studentTaskAction}>
                        <input type="hidden" name="task_id" value={t.id} /><input type="hidden" name="op" value="done" />
                        <button type="submit" aria-label={`Mark done: ${t.title}`} className="mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full border-2 border-line-strong hover:border-teal" />
                      </ActionForm>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14.5px] text-ink">{t.title}</span>
                      <span className="mt-0.5 flex flex-wrap gap-1.5">
                        {t.mandatory && <Chip tone="mandatory">Mandatory</Chip>}
                        {t.due_at && <Chip tone={daysUntil(t.due_at, now) < 0 ? "overdue" : "neutral"}>{dueLabel(t.due_at, now)}</Chip>}
                        <Chip>{t.source}</Chip>
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Widget>
        </WidgetSlot>

        <WidgetSlot id="fees">
          <Widget title="Fees" icon={<Wallet />} href="/me/fees" i={5} className="h-full">
            <p className="text-[28px] font-semibold text-ink tabular">{aud(p.stats.balance)}</p>
            <p className="text-[13px] text-ink-3">outstanding</p>
            <ul className="mt-3 space-y-2">
              {p.invoices.filter((i) => i.paid_cents < i.amount_cents).map((i) => {
                const late = i.due_on < new Date().toISOString().slice(0, 10);
                return (
                  <li key={i.id} className="flex items-center justify-between gap-3 text-[14px]">
                    <span className="min-w-0 truncate text-ink-2">{i.description}</span>
                    <span className="shrink-0 text-right">
                      <span className="block font-medium text-ink tabular">{aud(i.amount_cents - i.paid_cents)}</span>
                      <span className={cx("block text-[12.5px]", late ? "text-bad" : "text-ink-3")}>{late ? "Overdue" : `Due ${day(i.due_on)}`}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </Widget>
        </WidgetSlot>

        <WidgetSlot id="news">
          <Widget title="Announcements" icon={<Megaphone />} href="/me/news" i={6} className="h-full">
            <ul className="space-y-2.5">
              {p.announcements.slice(0, 4).map((a) => (
                <li key={a.id}>
                  <Link href={`/me/news#${a.id}`} className="group flex items-start gap-2.5">
                    <span className={cx("mt-2 size-2 shrink-0 rounded-full", a.read ? "bg-transparent" : "bg-teal")} aria-label={a.read ? undefined : "Unread"} />
                    <span className="min-w-0 flex-1">
                      <span className={cx("block text-[14.5px] group-hover:text-teal", a.read ? "text-ink-2" : "font-semibold text-ink")}>{a.title}</span>
                      <span className="block text-[12.5px] text-ink-3">{a.source} · {relative(a.published_at, now)}{a.pinned ? " · Pinned" : ""}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Widget>
        </WidgetSlot>

        <WidgetSlot id="results">
          <Widget title="Results" icon={<ChartColumn />} href="/me/results" i={7} className="h-full">
            <BarChart data={p.stats.gpaHistory} label="GPA by trimester" height={150} />
          </Widget>
        </WidgetSlot>

        <WidgetSlot id="events">
          <Widget title="Events for you" icon={<Ticket />} href="/me/events" i={8} className="h-full">
            <ul className="space-y-2.5">
              {p.events.slice(0, 3).map((e) => {
                const d = new Date(e.starts_at);
                return (
                  <li key={e.id} className="flex items-center gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface-2 text-center leading-none text-ink">
                      <span><span className="block text-[10.5px] uppercase text-ink-3">{d.toLocaleDateString("en-AU", { month: "short", timeZone: "Australia/Melbourne" })}</span><span className="block text-[16px] font-semibold tabular">{d.toLocaleDateString("en-AU", { day: "numeric", timeZone: "Australia/Melbourne" })}</span></span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14.5px] font-medium text-ink">{e.title}</span>
                      <span className="block truncate text-[12.5px] text-ink-3">{e.location}</span>
                    </span>
                    {e.mine && <Chip tone="good">Going</Chip>}
                  </li>
                );
              })}
            </ul>
          </Widget>
        </WidgetSlot>

        <WidgetSlot id="wellbeing">
          <Widget title="Wellbeing check-in" icon={<HeartHandshake />} i={9} className="h-full">
            <MoodCheckin last={latestMood} />
          </Widget>
        </WidgetSlot>

        <WidgetSlot id="help">
          <Widget title="Ask MIHE" icon={<LifeBuoy />} href="/me/help" linkLabel="My requests" i={10} className="h-full">
            <p className="text-[14px] text-ink-2">Fees, enrolment, IT, documents or wellbeing: one form, and we route it to the right team.</p>
            <p className="mt-2 text-[13px] text-ink-3">{p.cases.filter((c) => !["resolved", "closed"].includes(c.status)).length} open request(s)</p>
            <Link href="/me/help#ask" className="mt-3 inline-flex h-9 items-center rounded-md bg-primary px-3.5 text-[14px] font-medium text-on-primary hover:bg-primary-hover">Ask for help</Link>
          </Widget>
        </WidgetSlot>
      </div>

      <p className="mt-8 text-center text-[12.5px] text-ink-4">My MIHE · Synthetic demonstration data</p>
    </div>
  );
}
