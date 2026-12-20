import { redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { requirePermission } from "@/lib/auth/session";
import { getPortal } from "@/lib/services/portal";
import { withdrawalTiming } from "@/lib/portal-rules";
import { ActionForm, Submit } from "@/components/action-form";
import { enrolNextAction, withdrawUnitAction } from "@/app/actions";
import { DescriptionList, Note, PageHeader, cx, panelClass } from "@/components/ui";
import { Chip, ProgressRing, STATUS_WORD } from "@/components/portal";
import { day } from "@/lib/format";

export const metadata = { title: "Study plan · My MIHE" };

const TONE = { passed: "passed", enrolled: "enrolled", planned: "planned", failed: "failed", withdrawn: "withdrawn" } as const;

export default async function StudyPlan() {
  const user = await requirePermission("self.portal");
  if (!user.student_id) redirect("/");
  const p = await getPortal(user);
  const periods = [...new Map(p.plan.map((u) => [u.period_id, u.period_label])).entries()];
  const today = new Date().toISOString().slice(0, 10);
  const timing = p.period ? withdrawalTiming(today, p.period) : "too_late";
  const current = p.plan.filter((u) => u.period_id === p.period?.id && u.status === "enrolled");
  const nextPlanned = p.plan.filter((u) => u.period_id === p.next?.id && u.status === "planned");
  const nextEnrolled = p.plan.filter((u) => u.period_id === p.next?.id && u.status === "enrolled");
  const blockers = p.tasks.filter((t) => t.blocks_enrolment && !t.completed_at);
  const passedOrNow = new Set(p.plan.filter((u) => u.status === "passed" || u.status === "enrolled").map((u) => u.unit_code));
  const cp = (s: string) => p.plan.filter((u) => u.status === s).reduce((n, u) => n + u.credit_points, 0);

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader eyebrow="My study" title="Study plan and enrolment" description={`${p.student.programme_code} ${p.student.programme} · ${p.student.campus}`} />

      <div className="mb-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className={cx(panelClass, "flex flex-wrap items-center gap-6 p-5")} aria-label="Course overview">
          <ProgressRing value={cp("passed")} max={p.student.total_units * 12} size={104} label={`${cp("passed")} of ${p.student.total_units * 12} credit points`}>
            <span><span className="block text-[18px] font-semibold text-ink tabular">{cp("passed")}</span><span className="text-[11.5px] text-ink-3">of {p.student.total_units * 12} cp</span></span>
          </ProgressRing>
          <DescriptionList cols={2} className="min-w-0 flex-1" items={[
            ["Student", `${p.student.full_name} (${p.student.id})`],
            ["Course GPA", `${p.stats.gpa.toFixed(2)} / 7`],
            ["Academic standing", p.student.academic_standing === "satisfactory" ? "Good standing" : p.student.academic_standing.replace("_", " ")],
            ["Credit points", `${cp("passed")} passed · ${cp("enrolled")} enrolled · ${cp("planned")} planned`],
            ["Commenced", day(p.student.commenced_on)],
            ["Study load", `${current.length} units this trimester${p.student.international ? " (visa minimum: 3)" : ""}`],
          ]} />
        </section>

        <section className={cx(panelClass, "p-5")} aria-labelledby="h-enrol">
          <h2 id="h-enrol" className="text-[16px] font-semibold text-ink">Enrol for {p.next?.label ?? "next trimester"}</h2>
          {nextEnrolled.length > 0 ? (
            <p className="mt-2 text-[14px] text-good">You&apos;re enrolled in {nextEnrolled.map((u) => u.unit_code).join(", ")}.</p>
          ) : (
            <>
              <p className="mt-1 text-[14px] text-ink-3">{nextPlanned.length} planned unit(s): {nextPlanned.map((u) => u.unit_code).join(", ") || "none"}. We check prerequisites, your study load and any blocking tasks.</p>
              {blockers.length > 0 && (
                <div className="mt-3"><Note tone="warn"><Lock className="mr-1 inline size-3.5" aria-hidden />Blocked until you complete: {blockers.map((b) => b.title).join("; ")}. You can do this from your dashboard.</Note></div>
              )}
              <ActionForm action={enrolNextAction} className="mt-3"><Submit>Enrol in planned units</Submit></ActionForm>
            </>
          )}
        </section>
      </div>

      <section aria-labelledby="h-plan" className="mb-8">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <h2 id="h-plan" className="text-[18px] font-semibold text-ink">Your plan</h2>
          <p className="flex flex-wrap gap-1.5 text-[13px]">{Object.entries(STATUS_WORD).map(([k, v]) => <Chip key={k} tone={TONE[k as keyof typeof TONE]}>{v}</Chip>)}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {periods.map(([id, label], i) => {
            const units = p.plan.filter((u) => u.period_id === id);
            const isNow = id === p.period?.id;
            return (
              <div key={id} className={cx(panelClass, "animate-rise p-4", isNow && "ring-2 ring-teal")} style={{ ["--i" as string]: i }}>
                <p className="mb-2.5 flex items-center justify-between text-[13.5px] font-semibold text-ink">{label}{isNow && <Chip tone="info">Now</Chip>}</p>
                <ul className="space-y-2">
                  {units.map((u) => {
                    const missing = u.status === "planned" ? u.prerequisites.filter((x) => !passedOrNow.has(x)) : [];
                    return (
                      <li key={u.unit_code} className="rounded-lg border border-line px-3 py-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13.5px] font-semibold text-ink">{u.unit_code}</span>
                          <Chip tone={TONE[u.status as keyof typeof TONE]}>{u.grade ?? STATUS_WORD[u.status]}</Chip>
                        </div>
                        <p className="mt-0.5 text-[13px] leading-snug text-ink-2">{u.name}</p>
                        <p className="mt-0.5 text-[12px] text-ink-4">{u.core ? "Core" : "Elective"} · {u.credit_points} cp{u.mark !== null ? ` · ${u.mark}%` : ""}</p>
                        {missing.length > 0 && <p className="mt-1 text-[12px] text-warn-ink">Needs {missing.join(", ")} first</p>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="h-withdraw" className={cx(panelClass, "p-5")}>
        <h2 id="h-withdraw" className="text-[18px] font-semibold text-ink">Withdraw from a unit</h2>
        {p.period && (
          <p className="mt-1 text-[14px] text-ink-3">
            {p.period.label}: census was {day(p.period.census_on)}. Last day to withdraw without a fail: <strong className="text-ink">{day(p.period.last_withdraw_on)}</strong>.
            {timing === "after_census" && " Census has passed, so fees for a withdrawn unit still apply."}
          </p>
        )}
        {timing === "too_late" ? <div className="mt-3"><Note tone="warn">The withdrawal period has closed. Ask Registry through Help and requests.</Note></div> : current.length === 0 ? <p className="mt-3 text-[14px] text-ink-3">You are not enrolled in any units this trimester.</p> : (
          <ul className="mt-3 divide-y divide-line">
            {current.map((u) => (
              <li key={u.unit_code} className="flex flex-wrap items-center gap-3 py-3">
                <span className="min-w-0 flex-1 text-[14.5px] text-ink"><strong>{u.unit_code}</strong> {u.name}</span>
                <details className="group">
                  <summary className="cursor-pointer list-none rounded-md border border-line-strong px-3 py-1 text-[13px] font-medium text-bad hover:bg-bad-bg">Withdraw…</summary>
                  <div className="mt-2 max-w-sm rounded-xl border border-line bg-surface-2 p-3 text-[13.5px] text-ink-2">
                    <p>Withdrawing removes {u.unit_code} and its classes from your timetable. {timing === "before_census" ? "It is before census, so you won't be charged." : "No fail grade is recorded, but fees still apply."}{p.student.international ? " Check your visa study load first." : ""}</p>
                    <ActionForm action={withdrawUnitAction} className="mt-2">
                      <input type="hidden" name="unit_code" value={u.unit_code} />
                      <Submit size="sm" variant="danger">Confirm withdrawal from {u.unit_code}</Submit>
                    </ActionForm>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
