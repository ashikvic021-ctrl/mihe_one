import Link from "next/link";
import { Lock } from "lucide-react";
import { Badge, Card, CardHeader, StatusBadge } from "@/components/ui";
import { aud, day, relative } from "@/lib/format";
import type { getStudent360 } from "@/lib/services/records";

type Data = NonNullable<Awaited<ReturnType<typeof getStudent360>>>;

export function Student360({ data, self, side }: { data: Data; self?: boolean; side?: React.ReactNode }) {
  const s = data.student;
  const progress = (s.units_completed / s.total_units) * 100;
  const balance = data.invoices?.reduce((sum, i) => sum + Number(i.amount_cents) - Number(i.paid_cents), 0) ?? 0;
  const initials = s.full_name.split(" ").map((p) => p[0]).join("").slice(0, 2);
  return (
    <div className="space-y-6">
      <Card className="p-5">
        <div className="flex flex-wrap items-center gap-4">
          <span className="grid size-14 place-items-center rounded-2xl bg-navy text-lg font-semibold text-white dark:bg-teal dark:text-navy">{initials}</span>
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-semibold text-ink">{s.full_name}</h2>
            <p className="text-sm text-ink-3">{s.id} · {s.programme}</p>
            <div className="mt-2 flex flex-wrap gap-2"><StatusBadge status={s.status} /><Badge>{s.campus}</Badge>{s.international && <Badge>International (CRICOS)</Badge>}</div>
          </div>
        </div>
        <div className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-4">
          <Stat label="Course progress" value={`${progress.toFixed(1)}%`} />
          <Stat label="Units completed" value={`${s.units_completed}/${s.total_units}`} />
          <Stat label="Service requests" value={String(data.cases.length)} />
          <div><p className="text-xs text-ink-3">Academic standing</p><div className="mt-1"><StatusBadge status={s.academic_standing} /></div></div>
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Journey timeline" description="Enquiry → application → enrolment → today" />
            <ol className="relative space-y-0 px-5 py-4">
              {data.timeline.map((t, i) => (
                <li key={t.id} className="relative flex gap-3 pb-4 last:pb-0">
                  <span className="relative z-10 mt-1 size-2.5 shrink-0 rounded-full border-2 border-teal bg-surface" />
                  {i < data.timeline.length - 1 && <span className="absolute left-[4px] top-3.5 h-full w-px bg-line" aria-hidden />}
                  <div><p className="text-sm text-ink">{t.title}</p><p className="text-xs text-ink-3">{t.source} · {day(t.occurred_at)}</p></div>
                </li>
              ))}
            </ol>
          </Card>
          <Card>
            <CardHeader title={self ? "My requests" : "Service requests"} />
            {data.cases.length === 0 ? <p className="px-5 py-6 text-sm text-ink-3">No requests.</p> : (
              <ul className="divide-y divide-line">{data.cases.map((c) => (
                <li key={c.id}><Link href={`/connect/${c.id}`} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm hover:bg-surface-2/60"><span className="text-ink">{c.number} · {c.subject}</span><StatusBadge status={c.status} /></Link></li>
              ))}</ul>
            )}
          </Card>
          {!self && (
            <Card>
              <CardHeader title="Support interventions" description="Confidential entries are visible only to Student Success" />
              <ul className="divide-y divide-line">
                {data.interventions.length === 0 && <li className="px-5 py-6 text-sm text-ink-3">None recorded.</li>}
                {data.interventions.map((i) => (
                  <li key={i.id} className="px-5 py-3 text-sm">
                    <p className="flex items-center gap-2 text-xs text-ink-3">{i.kind} · {day(i.created_at)} · {i.author}{i.confidential && <Badge tone="warn"><Lock className="size-3" />Confidential</Badge>}</p>
                    <p className="mt-1 text-ink">{i.summary ?? <span className="italic text-ink-3">Restricted. Your role cannot read confidential wellbeing notes.</span>}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
        <div className="space-y-6">
          {side}
          <Card>
            <CardHeader title={self ? "My fees" : "Fee account"} />
            {data.invoices ? (
              <div className="p-5 text-sm">
                <p className="text-xs text-ink-3">Outstanding balance</p>
                <p className={`text-xl font-semibold tabular ${balance > 0 ? "text-warn" : "text-ink"}`}>{aud(balance)}</p>
                <ul className="mt-3 space-y-2">{data.invoices.map((i) => (
                  <li key={i.id} className="flex justify-between gap-2 text-xs"><span className="text-ink-2">{i.description}<br /><span className="text-ink-3">Due {day(i.due_on)}</span></span><span className="text-right tabular text-ink">{aud(Number(i.paid_cents))} / {aud(Number(i.amount_cents))}</span></li>
                ))}</ul>
                <p className="mt-3 text-[11px] text-ink-3">The accounting system is the ledger of record.</p>
              </div>
            ) : <p className="flex items-center gap-2 px-5 py-6 text-sm text-ink-3"><Lock className="size-4" /> Fee information is restricted for your role.</p>}
          </Card>
          <Card className="p-5 text-sm">
            <dl className="grid grid-cols-[110px_1fr] gap-y-2">
              <dt className="text-ink-3">Adviser</dt><dd className="text-ink">{s.adviser ?? "—"}</dd>
              {!self && <><dt className="text-ink-3">Agency</dt><dd className="text-ink">{s.agency ?? "Direct applicant"}</dd></>}
              <dt className="text-ink-3">Commenced</dt><dd className="text-ink">{day(s.commenced_on)}</dd>
              <dt className="text-ink-3">Email</dt><dd className="truncate text-ink">{s.email}</dd>
            </dl>
          </Card>
          {!self && data.tasks.length > 0 && (
            <Card><CardHeader title="Open follow-ups" /><ul className="divide-y divide-line">{data.tasks.map((t) => <li key={t.id} className="px-5 py-2.5 text-sm"><p className="text-ink">{t.title}</p><p className="text-xs text-ink-3"><StatusBadge status={t.status} /> due {relative(t.due_at)}</p></li>)}</ul></Card>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return <div><p className="text-xs text-ink-3">{label}</p><p className="mt-1 text-xl font-semibold text-ink tabular">{value}</p></div>;
}
