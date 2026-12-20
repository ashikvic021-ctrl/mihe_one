import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, Info, Sparkles } from "lucide-react";
import { requireUser, has } from "@/lib/auth/session";
import { briefing, getCommandCentre } from "@/lib/services/command";
import { Badge, Card, CardHeader, PageHeader, SyntheticNote, Table, cx } from "@/components/ui";
import { when, relative, humanize } from "@/lib/format";

export const metadata = { title: "Command Centre" };

const FUNNEL = ["received", "documents", "assessment", "offer", "accepted", "enrolled"] as const;

export default async function CommandCentre() {
  const user = await requireUser();
  if (user.role === "student") redirect("/me");
  if (!has(user, "command.view")) redirect("/tasks");
  const cc = await getCommandCentre();
  const max = Math.max(...cc.monthly.map((m) => m.n), 1);
  const funnelMax = Math.max(...cc.funnel.map((f) => f.n), 1);
  const exceptions = cc.exceptions.filter((e) => e.count > 0);

  return (
    <>
      <PageHeader eyebrow="MIHE Command" title="Institutional Command Centre" description={`Good ${greeting()}, ${user.full_name.split(" ").slice(-2, -1)[0] ?? user.full_name}. What needs attention, who owns it and what happens next.`}
        actions={<><SyntheticNote /><span className="text-xs text-ink-3">Refreshed {when(cc.refreshedAt)}</span></>} />

      <Card className="mb-6 overflow-hidden border-navy/20 bg-gradient-to-r from-navy to-navy-2 text-white dark:from-surface dark:to-surface-2">
        <div className="flex flex-wrap items-start gap-4 p-5">
          <span className="grid size-9 place-items-center rounded-lg bg-white/10"><Sparkles className="size-4 text-[#4cc7c5]" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4cc7c5]">MIHE Intelligence · today&apos;s briefing</p>
            <ul className="mt-2 grid gap-1 text-sm text-white/85 lg:grid-cols-2">
              {briefing(cc).map((l) => <li key={l}>• {l}</li>)}
            </ul>
          </div>
          <Link href="/intelligence" className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium hover:bg-white/15">Ask a question <ArrowUpRight className="size-3.5" /></Link>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cc.kpis.map((k) => (
          <Card key={k.key} className="group relative flex flex-col p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-ink-3">{k.label}</p>
              <details className="relative">
                <summary className="cursor-pointer list-none text-ink-3 hover:text-ink" aria-label={`About ${k.label}`}><Info className="size-3.5" /></summary>
                <div className="absolute right-0 z-10 mt-1 w-64 rounded-lg border border-line bg-surface p-3 text-xs text-ink-2 shadow-lg">
                  <p><span className="font-medium text-ink">Definition:</span> {k.definition}</p>
                  <p className="mt-1.5"><span className="font-medium text-ink">Source:</span> {k.source}</p>
                  <p className="mt-1.5"><span className="font-medium text-ink">Refreshed:</span> {when(cc.refreshedAt)}</p>
                </div>
              </details>
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-ink tabular">{k.value}</p>
            <p className={cx("mt-1 text-xs", k.tone === "bad" ? "text-bad" : k.tone === "warn" ? "text-warn" : "text-ink-3")}>{k.sub}</p>
            <Link href={k.href} className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-teal hover:underline">Drill down <ArrowUpRight className="size-3" /></Link>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Action centre" description="Exceptions that need a person. Routine work is handled automatically." />
          {exceptions.length === 0 ? <p className="px-5 py-8 text-sm text-ink-3">Nothing needs attention right now.</p> : (
            <ul className="divide-y divide-line">
              {exceptions.map((e) => (
                <li key={e.key}>
                  <Link href={e.href} className="flex items-center gap-4 px-5 py-3 hover:bg-surface-2/60">
                    <span className={cx("grid h-9 min-w-9 place-items-center rounded-lg px-2 text-sm font-semibold tabular", e.severity === "high" ? "bg-bad-bg text-bad" : e.severity === "medium" ? "bg-warn-bg text-warn" : "bg-surface-2 text-ink-2")}>{e.count}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-ink">{e.label}</span>
                      <span className="block text-xs text-ink-3">Owner: {e.owner} · Next: {e.next}</span>
                    </span>
                    <ArrowUpRight className="size-4 text-ink-3" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Enrolments confirmed by month" description="Applications reaching Enrolled, last 6 months" />
          <div className="px-5 pb-4 pt-6">
            <div className="flex h-40 items-end gap-3" role="img" aria-label={`Enrolments by month: ${cc.monthly.map((m) => `${m.month} ${m.n}`).join(", ")}`}>
              {cc.monthly.map((m) => (
                <div key={m.month} className="group flex flex-1 flex-col items-center justify-end gap-1.5" title={`${m.month}: ${m.n} enrolments`}>
                  <span className="text-xs font-medium text-ink-2 tabular opacity-0 group-hover:opacity-100 group-last:opacity-100">{m.n}</span>
                  <div className="w-full max-w-10 rounded-t bg-teal" style={{ height: `${Math.max((m.n / max) * 120, 2)}px` }} />
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-3 border-t border-line pt-2">
              {cc.monthly.map((m) => <span key={m.month} className="flex-1 text-center text-xs text-ink-3">{m.month}</span>)}
            </div>
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3 [&>*]:min-w-0">
        <Card>
          <CardHeader title="Admissions funnel" description="All applications by current stage" action={<Link href="/admissions" className="text-xs font-medium text-teal">Open</Link>} />
          <ul className="space-y-2.5 p-5">
            {FUNNEL.map((s) => {
              const n = cc.funnel.find((f) => f.stage === s)?.n ?? 0;
              return (
                <li key={s} className="grid grid-cols-[90px_1fr_32px] items-center gap-3 text-sm" title={`${humanize(s)}: ${n}`}>
                  <span className="text-ink-2">{humanize(s)}</span>
                  <span className="h-2.5 rounded-r bg-surface-2"><span className="block h-full rounded-r bg-navy dark:bg-teal" style={{ width: `${(n / funnelMax) * 100}%` }} /></span>
                  <span className="text-right text-ink tabular">{n}</span>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Department workload" description="Open tasks, overdue, completed in 7 days" />
          <Table>
            <thead><tr><th>Team</th><th className="text-right">Open</th><th className="text-right">Overdue</th><th className="text-right">7d done</th></tr></thead>
            <tbody>
              {cc.teams.slice(0, 7).map((t) => (
                <tr key={t.team}><td className="text-ink">{t.team}</td><td className="text-right tabular">{t.open}</td><td className={cx("text-right tabular", t.overdue > 0 && "font-medium text-bad")}>{t.overdue}</td><td className="text-right tabular text-ink-3">{t.done_7}</td></tr>
              ))}
            </tbody>
          </Table>
        </Card>

        <Card>
          <CardHeader title="Recent institutional activity" action={has(user, "audit.view") ? <Link href="/audit" className="text-xs font-medium text-teal">Audit trail</Link> : undefined} />
          <ul className="divide-y divide-line">
            {cc.recent.map((a) => (
              <li key={a.id} className="flex items-start justify-between gap-3 px-5 py-2.5 text-sm">
                <span className="min-w-0"><span className="text-ink">{humanize(a.action)}</span><span className="block truncate text-xs text-ink-3">{a.actor_label}</span></span>
                <Badge>{relative(a.occurred_at)}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}

function greeting() {
  const h = Number(new Date().toLocaleString("en-AU", { hour: "numeric", hour12: false, timeZone: "Australia/Melbourne" }));
  return h < 12 ? "morning" : h < 17 ? "afternoon" : "evening";
}
