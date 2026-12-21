import { LiveRefresh } from "@/components/motion";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { ArrowRight, ChevronRight, GraduationCap, Timer, UserPlus, Wallet } from "lucide-react";
import { requireUser, has, type SessionUser } from "@/lib/auth/session";
import { getCommandCentre } from "@/lib/services/command";
import { obligations } from "@/lib/services/records";
import { NAV } from "@/lib/nav";
import { LinkButton, Metric, PageHeader, Section, Timeline, cx } from "@/components/ui";
import { BarChart, Funnel } from "@/components/charts";
import { day, humanize, num, relative, when } from "@/lib/format";

export const metadata = { title: "Command Centre" };

const FUNNEL = ["received", "documents", "assessment", "offer", "accepted", "enrolled"] as const;
const KPI_ICON: Record<string, ReactNode> = {
  students: <GraduationCap className="size-5" />,
  pipeline: <UserPlus className="size-5" />,
  collections: <Wallet className="size-5" />,
  sla: <Timer className="size-5" />,
};
const SEVERITY_ORDER = { high: 0, medium: 1, low: 2 } as const;

/** Only link a figure to records the viewer is allowed to open. */
function canOpen(user: SessionUser, href: string) {
  const path = href.split("?")[0];
  const item = NAV.flatMap((g) => g.items).find((i) => i.href === path);
  return !item?.permission || has(user, item.permission);
}

export default async function CommandCentre() {
  const user = await requireUser();
  if (user.role === "student") redirect("/me");
  if (!has(user, "command.view")) redirect("/tasks");
  const [cc, obs] = await Promise.all([getCommandCentre(), has(user, "governance.view") ? obligations() : Promise.resolve([])]);
  const k = Object.fromEntries(cc.kpis.map((x) => [x.key, x]));
  const link = (href: string) => (canOpen(user, href) ? href : undefined);
  const exceptions = cc.exceptions.filter((e) => e.count > 0).sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || b.count - a.count);
  const deadlines = obs.filter((o) => o.status !== "complete").slice(0, 5);
  const r = cc.raw;
  const satisfactory = Math.max(r.active - r.at_risk - r.monitoring, 0);
  const headline = ["students", "pipeline", "collections", "sla"].map((key) => k[key]);
  const secondary = ["overdue", "approvals", "automation", "capacity"].map((key) => k[key]);

  return (
    <>
      <PageHeader eyebrow="Institution overview" title="Command Centre"
        meta={<><span>Trimester 3, 2026</span><span aria-hidden className="text-ink-4">·</span><span>All campuses</span><span aria-hidden className="text-ink-4">·</span><LiveRefresh updatedAt={when(cc.refreshedAt)} /></>}
        actions={<>
          <LinkButton href="/intelligence" variant="secondary">Ask a question</LinkButton>
          {r.approvals_pending > 0 && <LinkButton href="/approvals" variant="primary">Review approvals <span className="tabular opacity-70">{r.approvals_pending}</span></LinkButton>}
        </>} />

      {/* B. Institutional performance */}
      <section aria-label="Institutional performance">
        <div className="stagger grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {headline.map((m) => (
            <div key={m.key} className="lift relative flex flex-col overflow-hidden rounded-xl border border-line bg-surface p-5 shadow-quiet">
              <span className="mb-4 grid size-10 place-items-center rounded-lg bg-teal-soft text-teal-strong" aria-hidden>{KPI_ICON[m.key]}</span>
              <Metric size="lg" label={m.label} value={m.value} sub={m.sub} tone={m.tone === "good" ? undefined : m.tone} href={link(m.href)} definition={m.definition} source={m.source} />
              <div className="mt-auto pt-4">
                {m.key === "students" && (
                  <span className="flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full" aria-hidden>
                    <span className="animate-grow-x bg-teal" style={{ width: `${(satisfactory / Math.max(r.active, 1)) * 100}%` }} />
                    <span className="animate-grow-x bg-warn" style={{ width: `${(r.monitoring / Math.max(r.active, 1)) * 100}%`, "--i": 1 } as CSSProperties} />
                    <span className="animate-grow-x bg-bad" style={{ width: `${(r.at_risk / Math.max(r.active, 1)) * 100}%`, "--i": 2 } as CSSProperties} />
                  </span>
                )}
                {m.key === "pipeline" && (
                  <span className="flex h-7 items-end gap-1" aria-hidden title="Enrolments, last six months">
                    {cc.monthly.map((x, i) => <span key={x.month} className={cx("animate-grow-y flex-1 rounded-t-[2px]", i === cc.monthly.length - 1 ? "bg-teal" : "bg-chart-3")} style={{ height: `${Math.max((x.n / Math.max(...cc.monthly.map((y) => y.n), 1)) * 100, 6)}%`, "--i": i } as CSSProperties} />)}
                  </span>
                )}
                {m.ratio !== undefined && (
                  <span className="block h-1.5 w-full overflow-hidden rounded-full bg-surface-3" aria-hidden>
                    <span className={cx("animate-grow-x block h-full rounded-full", m.tone === "bad" ? "bg-bad" : m.tone === "warn" ? "bg-warn" : "bg-teal")} style={{ width: `${Math.min(m.ratio, 100)}%` }} />
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-y-5 rounded-xl border border-line bg-surface px-5 py-4 shadow-quiet lg:grid-cols-4 lg:divide-x lg:divide-line [&>*]:pr-4 lg:[&>*]:px-5 lg:[&>*:first-child]:pl-0">
          {secondary.map((m) => <Metric key={m.key} label={m.label} value={m.value} sub={m.sub} tone={m.tone === "good" ? undefined : m.tone} href={link(m.href)} definition={m.definition} source={m.source} />)}
        </div>
      </section>

      {/* C. Analysis */}
      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Section panel title="Enrolments confirmed" description="Applications reaching Enrolled, last six months"
          action={link("/admissions") && <Link href="/admissions" className="text-[14px] font-medium text-teal-strong hover:underline">Admissions</Link>}>
          <BarChart data={cc.monthly.map((m) => ({ label: m.month, value: m.n }))} label="Enrolments confirmed by month" height={260} />
        </Section>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
          <Section panel title="Recruitment funnel" description="Applications by current stage">
            <Funnel stages={FUNNEL.map((s) => ({ label: humanize(s), value: cc.funnel.find((f) => f.stage === s)?.n ?? 0 }))} label="Applications by stage" href={link("/admissions")} />
          </Section>
          <Section panel title="Student success" description="Academic standing of active students">
            <div className="flex h-2 overflow-hidden rounded-full bg-surface-2" role="img" aria-label={`${satisfactory} satisfactory, ${r.monitoring} monitoring, ${r.at_risk} at risk`}>
              <span className="bg-chart-3" style={{ width: `${(satisfactory / Math.max(r.active, 1)) * 100}%` }} />
              <span className="border-l-2 border-surface bg-warn" style={{ width: `${(r.monitoring / Math.max(r.active, 1)) * 100}%` }} />
              <span className="border-l-2 border-surface bg-bad" style={{ width: `${(r.at_risk / Math.max(r.active, 1)) * 100}%` }} />
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-3 text-[14px]">
              {([["Satisfactory", satisfactory, "bg-chart-3", "satisfactory"], ["Monitoring", r.monitoring, "bg-warn", "monitoring"], ["At risk", r.at_risk, "bg-bad", "at_risk"]] as const).map(([l, n, c, q]) => (
                <div key={l}>
                  <dt className="flex items-center gap-1.5 text-xs text-ink-3"><span className={cx("size-1.5 rounded-full", c)} aria-hidden />{l}</dt>
                  <dd className="mt-0.5 font-medium text-ink tabular">{has(user, "students.view") ? <Link href={`/students?standing=${q}`} className="hover:text-teal-strong">{num(n)}</Link> : num(n)}</dd>
                </div>
              ))}
            </dl>
          </Section>
        </div>
      </div>

      {/* D. Action centre */}
      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Section panel title="Needs attention" description="Exceptions that need a person, with owner and next step">
          {exceptions.length === 0 ? <p className="py-6 text-[14px] text-ink-3">Nothing needs attention right now.</p> : (
            <ul className="-mx-5 divide-y divide-line border-t border-line">
              {exceptions.map((e) => {
                const href = link(e.href);
                const inner = (
                  <>
                    <span className={cx("w-10 shrink-0 text-right text-[21px] font-semibold tracking-tight tabular", e.severity === "high" ? "text-bad" : e.severity === "medium" ? "text-warn-ink" : "text-ink-2")}>{e.count}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14.5px] font-medium text-ink">{e.label}</span>
                      <span className="block truncate text-xs text-ink-3">{e.owner} · {e.next}</span>
                    </span>
                    <span className="sr-only">Severity {e.severity}</span>
                    {href && <ChevronRight className="size-4 shrink-0 text-ink-5 transition-transform group-hover:translate-x-0.5 group-hover:text-ink-2" aria-hidden />}
                  </>
                );
                return <li key={e.key}>{href ? <Link href={href} className="group flex items-center gap-4 px-5 py-3 hover:bg-surface-2/50">{inner}</Link> : <div className="flex items-center gap-4 px-5 py-3">{inner}</div>}</li>;
              })}
            </ul>
          )}
        </Section>
        <Section panel title="Compliance deadlines" description="Next obligations not yet complete" action={has(user, "governance.view") && <Link href="/governance" className="text-[14px] font-medium text-teal-strong hover:underline">Register</Link>}>
          {deadlines.length === 0 ? <p className="py-6 text-[14px] text-ink-3">No open obligations.</p> : (
            <ul className="-mx-5 divide-y divide-line border-t border-line">
              {deadlines.map((o) => (
                <li key={o.id}>
                  <Link href={`/governance#${o.id}`} className="flex items-start gap-4 px-5 py-3 hover:bg-surface-2/50">
                    <span className="w-14 shrink-0 text-xs leading-5 text-ink-3 tabular">{day(o.due_on).replace(/ \d{4}$/, "")}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14.5px] text-ink">{o.title}</span>
                      <span className="block text-xs text-ink-3">{o.source} · {o.owner ?? "Unassigned"}</span>
                    </span>
                    <span className={cx("shrink-0 text-xs tabular", o.days_left < 0 ? "font-medium text-bad" : o.days_left <= 30 ? "font-medium text-warn-ink" : "text-ink-3")}>
                      {o.days_left < 0 ? `${-o.days_left}d overdue` : `${o.days_left}d`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      {/* E. Institutional activity */}
      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Section panel title="Department workload" description="Open tasks, overdue, and completed in the last 7 days"
          action={<Link href="/tasks?view=all" className="text-[14px] font-medium text-teal-strong hover:underline">All tasks</Link>}>
          <table className="w-full text-[14px]">
            <thead><tr className="border-b border-line text-xs text-ink-3"><th className="py-2 text-left font-medium">Team</th><th className="py-2 text-right font-medium">Open</th><th className="py-2 text-right font-medium">Overdue</th><th className="py-2 text-right font-medium">Done 7d</th><th className="w-[28%] py-2 pl-6 text-left font-medium"><span className="sr-only">Load</span></th></tr></thead>
            <tbody>
              {cc.teams.slice(0, 8).map((t) => {
                const max = Math.max(...cc.teams.map((x) => x.open), 1);
                return (
                  <tr key={t.team} className="border-b border-line last:border-0">
                    <td className="py-2.5 text-ink">{t.team}</td>
                    <td className="py-2.5 text-right tabular text-ink">{t.open}</td>
                    <td className={cx("py-2.5 text-right tabular", t.overdue > 0 ? "font-medium text-bad" : "text-ink-4")}>{t.overdue}</td>
                    <td className="py-2.5 text-right tabular text-ink-3">{t.done_7}</td>
                    <td className="py-2.5 pl-6" aria-hidden><span className="flex h-1.5 overflow-hidden rounded-full bg-surface-2"><span className="bg-chart-1" style={{ width: `${((t.open - t.overdue) / max) * 100}%` }} /><span className="bg-bad" style={{ width: `${(t.overdue / max) * 100}%` }} /></span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Section>
        <Section panel title="Recent activity" action={has(user, "audit.view") && <Link href="/audit" className="inline-flex items-center gap-1 text-[14px] font-medium text-teal-strong hover:underline">Audit trail <ArrowRight className="size-3.5" /></Link>}>
          <Timeline items={cc.recent.map((a) => ({ id: a.id, title: humanize(a.action), meta: `${a.actor_label} · ${relative(a.occurred_at)}` }))} />
        </Section>
      </div>
    </>
  );
}
