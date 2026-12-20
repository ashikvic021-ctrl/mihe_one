import Link from "next/link";
import { AlertTriangle, Lock } from "lucide-react";
import { Eyebrow, Metric, Note, RecordHeader, Status, Tabs, Timeline, initials, cx } from "@/components/ui";
import { Meter } from "@/components/charts";
import { aud, day, relative } from "@/lib/format";
import type { getStudent360 } from "@/lib/services/records";

type Data = NonNullable<Awaited<ReturnType<typeof getStudent360>>>;
export const STUDENT_TABS = ["overview", "academic", "finance", "support", "activity"] as const;
export type StudentTab = (typeof STUDENT_TABS)[number];

/** Staff view of a student record: identity header, tabs, and a contextual side panel. */
export function Student360({ data, side, tab }: { data: Data; side?: React.ReactNode; tab: StudentTab }) {
  const s = data.student;
  const base = `/students/${encodeURIComponent(s.id)}`;
  const progress = (s.units_completed / s.total_units) * 100;
  const balance = data.invoices?.reduce((sum, i) => sum + Number(i.amount_cents) - Number(i.paid_cents), 0) ?? 0;
  const overdue = data.invoices?.filter((i) => new Date(i.due_on) < new Date() && Number(i.paid_cents) < Number(i.amount_cents)) ?? [];
  const openCases = data.cases.filter((c) => !["resolved", "closed"].includes(c.status));
  const openTasks = data.tasks.filter((t) => t.status !== "done");

  const alerts: { tone: "bad" | "warn"; text: string; href?: string }[] = [];
  if (s.academic_standing === "at_risk") alerts.push({ tone: "bad", text: "Flagged at risk. Supportive outreach is human-reviewed.", href: `${base}?tab=support` });
  else if (s.academic_standing === "monitoring") alerts.push({ tone: "warn", text: "Academic progress is being monitored.", href: `${base}?tab=academic` });
  if (overdue.length) alerts.push({ tone: "warn", text: `${overdue.length} overdue invoice${overdue.length === 1 ? "" : "s"}.`, href: `${base}?tab=finance` });

  return (
    <>
      <RecordHeader title={s.full_name} avatar={initials(s.full_name)} identifier={s.id} status={<Status status={s.status} />}
        meta={[
          { label: "Programme", value: s.programme },
          { label: "Campus", value: s.campus },
          { label: "Commenced", value: day(s.commenced_on) },
          { label: "Standing", value: <Status status={s.academic_standing} /> },
          { label: "Enrolment type", value: s.international ? "International (CRICOS)" : "Domestic" },
        ]} />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)] px-5 pb-6 pt-2">
          <Tabs current={tab} className="-mx-5 mb-6 px-5" items={[
            { key: "overview", label: "Overview", href: base },
            { key: "academic", label: "Academic", href: `${base}?tab=academic` },
            { key: "finance", label: "Finance", href: `${base}?tab=finance` },
            { key: "support", label: "Support", href: `${base}?tab=support`, count: data.cases.length + data.interventions.length },
            { key: "activity", label: "Activity", href: `${base}?tab=activity`, count: data.timeline.length },
          ]} />

          {tab === "overview" && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
                <Metric label="Course progress" value={`${progress.toFixed(0)}%`} sub={`${s.units_completed} of ${s.total_units} units`} href={`${base}?tab=academic`} />
                {data.invoices ? <Metric label="Outstanding balance" value={aud(balance)} sub={overdue.length ? `${overdue.length} overdue` : "Nothing overdue"} tone={overdue.length ? "warn" : undefined} href={`${base}?tab=finance`} />
                  : <div><p className="text-[12.5px] text-ink-3">Outstanding balance</p><p className="mt-2 flex items-center gap-1.5 text-[13px] text-ink-3"><Lock className="size-3.5" /> Fee information is restricted for your role.</p></div>}
                <Metric label="Open requests" value={String(openCases.length)} sub={`${data.cases.length} in total`} href={`${base}?tab=support`} />
                <Metric label="Open follow-ups" value={String(openTasks.length)} sub="Assigned tasks" />
              </div>
              <div>
                <h2 className="mb-3 text-[15px] font-semibold text-ink">Open service requests</h2>
                <CaseList cases={openCases} empty="No open requests." />
              </div>
              <div>
                <div className="mb-3 flex items-baseline justify-between"><h2 className="text-[15px] font-semibold text-ink">Recent activity</h2><Link href={`${base}?tab=activity`} className="text-[13px] font-medium text-teal-strong hover:underline">View all</Link></div>
                <Timeline items={data.timeline.slice(0, 5).map((t) => ({ id: t.id, title: t.title, meta: `${t.source} · ${day(t.occurred_at)}` }))} />
              </div>
            </div>
          )}

          {tab === "academic" && (
            <div className="space-y-8">
              <div className="max-w-xl">
                <div className="flex items-baseline justify-between"><h2 className="text-[15px] font-semibold text-ink">Course progress</h2><span className="text-[13px] text-ink-2 tabular">{s.units_completed} / {s.total_units} units</span></div>
                <div className="mt-3"><Meter value={s.units_completed} max={s.total_units} label="Course progress" tone={s.academic_standing === "at_risk" ? "bad" : undefined} /></div>
              </div>
              <dl className="grid max-w-2xl gap-x-8 gap-y-4 border-t border-line pt-6 text-[13px] sm:grid-cols-3">
                <div><dt className="text-xs text-ink-3">Programme</dt><dd className="mt-0.5 text-ink">{s.programme} <span className="text-ink-3">({s.programme_code})</span></dd></div>
                <div><dt className="text-xs text-ink-3">Academic standing</dt><dd className="mt-0.5"><Status status={s.academic_standing} /></dd></div>
                <div><dt className="text-xs text-ink-3">Commenced</dt><dd className="mt-0.5 text-ink">{day(s.commenced_on)}</dd></div>
              </dl>
              <Note>Unit enrolments, results and attendance stay in the student information system, the record of authority. They appear here when the SIS is connected (Release 3).</Note>
            </div>
          )}

          {tab === "finance" && (data.invoices ? (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
                <Metric label="Outstanding balance" value={aud(balance)} tone={balance > 0 ? "warn" : undefined} sub={overdue.length ? `${overdue.length} overdue` : "Nothing overdue"} />
                <Metric label="Billed" value={aud(data.invoices.reduce((n, i) => n + Number(i.amount_cents), 0))} />
                <Metric label="Paid" value={aud(data.invoices.reduce((n, i) => n + Number(i.paid_cents), 0))} />
              </div>
              <table className="w-full text-[13px]">
                <thead><tr className="border-b border-line text-xs text-ink-3"><th className="py-2 text-left font-medium">Invoice</th><th className="py-2 text-left font-medium">Due</th><th className="py-2 text-right font-medium">Paid</th><th className="py-2 text-right font-medium">Amount</th><th className="py-2 pl-4 text-left font-medium">Status</th></tr></thead>
                <tbody>{data.invoices.map((i) => {
                  const paid = Number(i.paid_cents) >= Number(i.amount_cents);
                  const late = !paid && new Date(i.due_on) < new Date();
                  return (
                    <tr key={i.id} className="border-b border-line last:border-0">
                      <td className="py-2.5"><span className="text-ink">{i.description}</span><span className="block font-mono text-[11px] text-ink-3">{i.id}</span></td>
                      <td className={cx("py-2.5 tabular", late ? "text-bad" : "text-ink-2")}>{day(i.due_on)}</td>
                      <td className="py-2.5 text-right tabular text-ink-2">{aud(Number(i.paid_cents))}</td>
                      <td className="py-2.5 text-right tabular text-ink">{aud(Number(i.amount_cents))}</td>
                      <td className="py-2.5 pl-4"><Status status={paid ? "paid" : late ? "overdue" : "open"} tone={paid ? "good" : late ? "bad" : "neutral"} label={paid ? "Paid" : late ? "Overdue" : "Open"} /></td>
                    </tr>
                  );
                })}</tbody>
              </table>
              <Note>The accounting system is the ledger of record. Refunds need a second finance approver.</Note>
            </div>
          ) : <p className="flex items-center gap-2 py-6 text-[13px] text-ink-3"><Lock className="size-4" /> Fee information is restricted for your role.</p>)}

          {tab === "support" && (
            <div className="space-y-8">
              <div><h2 className="mb-3 text-[15px] font-semibold text-ink">Service requests</h2><CaseList cases={data.cases} empty="No requests." /></div>
              <div>
                <h2 className="text-[15px] font-semibold text-ink">Support interventions</h2>
                <p className="mb-3 text-xs text-ink-3">Confidential entries are visible only to Student Success.</p>
                {data.interventions.length === 0 ? <p className="py-2 text-[13px] text-ink-3">None recorded.</p> : (
                  <ul className="divide-y divide-line border-y border-line">
                    {data.interventions.map((i) => (
                      <li key={i.id} className="py-3">
                        <p className="flex flex-wrap items-center gap-x-2 text-xs text-ink-3"><span className="font-medium text-ink-2">{i.kind}</span>· {day(i.created_at)} · {i.author}{i.confidential && <span className="inline-flex items-center gap-1 text-warn-ink"><Lock className="size-3" />Confidential</span>}</p>
                        <p className="mt-1 text-[13px] text-ink">{i.summary ?? <span className="italic text-ink-3">Restricted. Your role cannot read confidential wellbeing notes.</span>}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {tab === "activity" && <Timeline items={data.timeline.map((t) => ({ id: t.id, title: t.title, meta: `${t.source} · ${day(t.occurred_at)}` }))} empty="No activity recorded." />}
        </div>

        <aside className="space-y-6 self-start rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)] p-5" aria-label="Record context">
          {alerts.length > 0 && (
            <div className="space-y-2">
              {alerts.map((a) => (
                <Link key={a.text} href={a.href ?? base} className={cx("flex items-start gap-2 rounded-md px-3 py-2 text-[13px]", a.tone === "bad" ? "bg-bad-bg text-bad" : "bg-warn-bg text-warn-ink")}>
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />{a.text}
                </Link>
              ))}
            </div>
          )}
          <div>
            <Eyebrow className="mb-2">Assigned</Eyebrow>
            <dl className="space-y-2 text-[13px]">
              <div className="flex justify-between gap-3"><dt className="text-ink-3">Adviser</dt><dd className="text-right text-ink">{s.adviser ?? "—"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-ink-3">Agency</dt><dd className="text-right text-ink">{s.agency ?? "Direct applicant"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-ink-3">Email</dt><dd className="min-w-0 truncate text-right text-ink">{s.email}</dd></div>
            </dl>
          </div>
          {openTasks.length > 0 && (
            <div className="border-t border-line pt-5">
              <Eyebrow className="mb-2">Follow-ups</Eyebrow>
              <ul className="space-y-2.5">{openTasks.map((t) => <li key={t.id} className="text-[13px]"><p className="text-ink">{t.title}</p><p className="mt-0.5 flex items-center gap-2 text-xs text-ink-3"><Status status={t.status} className="text-xs" /> due {relative(t.due_at)}</p></li>)}</ul>
            </div>
          )}
          {side}
        </aside>
      </div>
    </>
  );
}

function CaseList({ cases, empty }: { cases: Data["cases"]; empty: string }) {
  if (!cases.length) return <p className="py-2 text-[13px] text-ink-3">{empty}</p>;
  return (
    <ul className="divide-y divide-line border-y border-line">
      {cases.map((c) => (
        <li key={c.id}>
          <Link href={`/connect/${c.id}`} className="flex items-center gap-4 py-2.5 text-[13px] hover:bg-surface-2/50">
            <span className="w-16 shrink-0 font-mono text-xs text-ink-3">{c.number}</span>
            <span className="min-w-0 flex-1 truncate text-ink">{c.subject}</span>
            <span className="hidden text-xs text-ink-3 sm:inline">{day(c.created_at)}</span>
            <Status status={c.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
