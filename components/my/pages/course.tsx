"use client";
import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, GraduationCap } from "lucide-react";
import { usePortal } from "@/components/my/portal-context";
import { MiniBars, PageHeader, StatusChip, statusTone } from "@/components/my/kit";
import { Button } from "@/components/my/ui";
import { cn } from "@/lib/my/utils";
import { courseProgress } from "@/lib/my/derive";
import { fmtNumber } from "@/lib/my/format";
import type { Unit } from "@/lib/my/types";

const STATUS_LABEL: Record<string, string> = { passed: "Passed", enrolled: "Enrolled", planned: "Planned", failed: "Failed", withdrawn: "Withdrawn" };
const CHIP: Record<string, string> = {
  good: "bg-good-soft text-good border-good/30", info: "bg-info-soft text-info border-info/30", warn: "bg-warn-soft text-warn border-warn/30",
  danger: "bg-danger-soft text-danger border-danger/30", neutral: "bg-muted text-muted-foreground border-border", brand: "bg-brand-tint text-brand border-brand/30",
};

function StudyPlan({ units }: { units: Unit[] }) {
  const columns = useMemo(() => {
    const map = new Map<string, Unit[]>();
    units.forEach((u) => {
      const key = `Y${u.year} T${u.period}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(u);
    });
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [units]);
  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
      <h2 className="mb-4 font-heading text-[16px] font-semibold text-foreground">Visual study plan</h2>
      <div className="-mx-1 overflow-x-auto pb-2">
        <div className="flex min-w-max gap-3 px-1">
          {columns.map(([label, list]) => (
            <div key={label} className="w-[190px] shrink-0">
              <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
              <div className="space-y-2">
                {list.map((u) => (
                  <div key={u.id} className={cn("rounded-xl border p-2.5", CHIP[statusTone(u.status)])}>
                    <p className="text-[12.5px] font-bold">{u.code}</p>
                    <p className="text-[12px] leading-snug">{u.title}</p>
                    <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide">{STATUS_LABEL[u.status]} · {u.type}{u.mark != null ? ` · ${u.mark}` : ""}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-3 text-[12.5px] text-muted-foreground">Status is shown as a label as well as a colour. Plan and change units in Enrolment.</p>
    </section>
  );
}

export default function CoursePage() {
  const { data } = usePortal();
  const student = data.student;
  const progress = courseProgress(student, data.units);
  const core = data.units.filter((u) => u.type === "core");
  const elective = data.units.filter((u) => u.type === "elective");
  const standing = student.standing === "good" ? "Good standing" : student.standing === "risk" ? "At risk" : student.standing;
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="My study" title="My course" description={`${student.course_code} ${student.course_title} · ${student.campus}`}
        actions={<Button asChild><Link href="/me/enrolment">Plan and enrol <ArrowRight aria-hidden="true" /></Link></Button>}>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <StatusChip tone="neutral">{student.student_id}</StatusChip>
          <StatusChip tone={student.standing === "good" ? "good" : "warn"}>{standing}</StatusChip>
          <StatusChip tone="info">{student.period}, week {student.week} of {student.weeks_total}</StatusChip>
        </div>
      </PageHeader>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Credit points completed", value: `${fmtNumber(progress.credits)} / ${fmtNumber(progress.required)}` },
          { label: "Units passed", value: `${progress.passedCount} of ${progress.totalCount}` },
          { label: "Course GPA", value: `${student.gpa.toFixed(1)} / 7` },
          { label: "Course progress", value: `${progress.percent}%` },
        ].map((tile) => (
          <div key={tile.label} className="rounded-2xl border border-border bg-card p-4 shadow-card">
            <p className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">{tile.label}</p>
            <p className="tnum mt-1 font-heading text-[22px] font-semibold text-foreground">{tile.value}</p>
          </div>
        ))}
      </div>
      <StudyPlan units={data.units} />
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
          <h2 className="mb-3 font-heading text-[16px] font-semibold text-foreground">Course overview</h2>
          <dl className="space-y-2.5 text-[13.5px]">
            {[
              ["Admission status", "Enrolled — full time"], ["Intake", data.intake], ["Campus", student.campus], ["Academic standing", standing],
              ["Core units", `${core.length} in your plan`], ["Elective units", `${elective.length} in your plan`],
            ].map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-4 border-b border-border pb-2 last:border-0">
                <dt className="text-muted-foreground">{k}</dt><dd className="text-right font-medium text-foreground">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
          <h2 className="mb-3 font-heading text-[16px] font-semibold text-foreground">GPA by study period</h2>
          <MiniBars height={190} data={student.gpa_by_period.map((g) => ({ label: g.period, value: g.gpa }))} format={(v) => `${v.toFixed(1)} / 7`} />
          <p className="mt-2 flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
            <GraduationCap aria-hidden="true" className="h-3.5 w-3.5" /> Course GPA is weighted by credit points across completed units.
          </p>
        </section>
      </div>
    </div>
  );
}
