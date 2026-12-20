import { requestTime } from "@/lib/format";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { getPortal } from "@/lib/services/portal";
import { earnedSoFar } from "@/lib/portal-rules";
import { PageHeader, cx, panelClass } from "@/components/ui";
import { BarChart, Meter } from "@/components/charts";
import { Chip, dueLabel } from "@/components/portal";
import { WhatIf } from "@/components/portal-client";
import { when } from "@/lib/format";

export const metadata = { title: "Results · My MIHE" };

export default async function Results() {
  const user = await requirePermission("self.portal");
  if (!user.student_id) redirect("/");
  const p = await getPortal(user);
  const now = requestTime();
  const current = p.plan.filter((u) => u.period_id === p.period?.id && u.status === "enrolled");
  const units = current.map((u) => ({ code: u.unit_code, name: u.name, items: p.assessments.filter((a) => a.unit_code === u.unit_code).map((a) => ({ title: a.title, weight: a.weight, mark: a.mark })) }));
  const passed = p.plan.filter((u) => u.status === "passed").reverse();

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader eyebrow="My study" title="Results and assessments" description={`Course GPA ${p.stats.gpa.toFixed(2)} / 7 · ${p.stats.unitsPassed} units passed`} />

      <div className="mb-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section aria-labelledby="h-now" className="space-y-4">
          <h2 id="h-now" className="text-[18px] font-semibold text-ink">{p.period?.label}</h2>
          {current.map((u) => {
            const items = p.assessments.filter((a) => a.unit_code === u.unit_code);
            const sofar = earnedSoFar(items);
            const weightDone = items.filter((a) => a.mark !== null).reduce((n, a) => n + a.weight, 0);
            return (
              <div key={u.unit_code} className={cx(panelClass, "p-5")}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-[15.5px] font-semibold text-ink">{u.unit_code} {u.name}</h3>
                  <span className="text-[13.5px] text-ink-3 tabular">{sofar} of {weightDone} marks so far</span>
                </div>
                <div className="mt-2"><Meter value={sofar} max={100} label={`${u.unit_code}: ${sofar} marks earned out of 100`} tone={weightDone > 0 && sofar / weightDone < 0.5 ? "bad" : undefined} /></div>
                <table className="mt-3 w-full text-[14px]">
                  <thead className="sr-only"><tr><th>Assessment</th><th>Weight</th><th>Due</th><th>Mark</th></tr></thead>
                  <tbody className="divide-y divide-line">
                    {items.map((a) => (
                      <tr key={a.id}>
                        <td className="py-2 pr-2 text-ink">{a.title}</td>
                        <td className="py-2 pr-2 text-ink-3 tabular">{a.weight}%</td>
                        <td className="py-2 pr-2 text-ink-3">{a.mark === null ? dueLabel(a.due_at, now) : when(a.due_at)}</td>
                        <td className="py-2 text-right">{a.mark === null ? <Chip>Not marked</Chip> : <span className="font-semibold text-ink tabular">{a.mark}%</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })}
        </section>
        <aside className="space-y-4">
          <section className={cx(panelClass, "p-5")} aria-labelledby="h-whatif">
            <h2 id="h-whatif" className="mb-1 text-[16px] font-semibold text-ink">What do I need?</h2>
            <p className="mb-3 text-[13.5px] text-ink-3">The average you need on what&apos;s left to reach each grade.</p>
            <WhatIf units={units} />
          </section>
          <section className={cx(panelClass, "p-5")} aria-labelledby="h-gpa">
            <h2 id="h-gpa" className="mb-3 text-[16px] font-semibold text-ink">GPA by trimester</h2>
            <BarChart data={p.stats.gpaHistory} label="GPA by trimester" height={160} />
          </section>
        </aside>
      </div>

      <section aria-labelledby="h-history" className={cx(panelClass, "p-5")}>
        <h2 id="h-history" className="mb-3 text-[18px] font-semibold text-ink">Academic history</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-[14px]">
            <thead><tr className="text-left text-[12.5px] uppercase tracking-[0.05em] text-ink-4"><th className="py-2 font-medium">Unit</th><th className="py-2 font-medium">Trimester</th><th className="py-2 text-right font-medium">Mark</th><th className="py-2 text-right font-medium">Grade</th></tr></thead>
            <tbody className="divide-y divide-line">
              {passed.map((u) => (
                <tr key={u.unit_code}>
                  <td className="py-2 text-ink"><strong>{u.unit_code}</strong> {u.name}</td>
                  <td className="py-2 text-ink-3">{u.period_label}</td>
                  <td className="py-2 text-right text-ink tabular">{u.mark}%</td>
                  <td className="py-2 text-right"><Chip tone="passed">{u.grade}</Chip></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
