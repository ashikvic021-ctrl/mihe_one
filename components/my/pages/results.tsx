"use client";
import { useMemo, useState } from "react";
import { Award, Calculator } from "lucide-react";
import { usePortal } from "@/components/my/portal-context";
import { PageHeader, StatusChip, statusTone } from "@/components/my/kit";
import { GRADES, PASS_MARK, gradeFor } from "@/lib/my/config";
import { unitMarkSoFar } from "@/lib/my/derive";
import { fmtNumber } from "@/lib/my/format";
import type { Assessment, Tone, Unit } from "@/lib/my/types";

const GRADE_TONE: Record<string, Tone> = { HD: "good", D: "good", C: "info", P: "warn", N: "danger" };

function WhatIf({ unit, items }: { unit: Unit; items: Assessment[] }) {
  const [target, setTarget] = useState("C");
  const calc = useMemo(() => {
    const marked = items.filter((a) => a.mark != null);
    const markedWeight = marked.reduce((n, a) => n + Number(a.weight || 0), 0);
    const earned = marked.reduce((n, a) => n + (Number(a.mark) / Number(a.out_of || 100)) * Number(a.weight || 0), 0);
    const remaining = Math.max(0, 100 - markedWeight);
    const band = GRADES.find((g) => g.code === target) || GRADES[2];
    const needed = Math.max(0, band.min - earned);
    const percent = remaining > 0 ? Math.round((needed / remaining) * 100) : null;
    return { earned, markedWeight, remaining, band, needed, percent };
  }, [items, target]);
  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
      <h2 className="mb-1 flex items-center gap-2 font-heading text-[16px] font-semibold text-foreground"><Calculator aria-hidden="true" className="h-4 w-4 text-brand" /> What-if calculator</h2>
      <p className="mb-4 text-[13px] text-muted-foreground">{unit.code} · {unit.title}</p>
      <label className="mb-3 block text-[13px] font-medium text-foreground">
        I want a
        <select value={target} onChange={(e) => setTarget(e.target.value)} className="ml-2 h-9 rounded-md border border-border bg-card px-2 text-[13px]">
          {GRADES.filter((g) => g.code !== "N").map((g) => <option key={g.code} value={g.code}>{g.label} ({g.min}%+)</option>)}
        </select>
      </label>
      <dl className="mb-4 space-y-2 text-[13.5px]">
        <div className="flex justify-between border-b border-border pb-2"><dt className="text-muted-foreground">Marks earned so far</dt><dd className="tnum font-medium text-foreground">{calc.earned.toFixed(1)}</dd></div>
        <div className="flex justify-between border-b border-border pb-2"><dt className="text-muted-foreground">Weighting already marked</dt><dd className="tnum font-medium text-foreground">{calc.markedWeight}%</dd></div>
        <div className="flex justify-between"><dt className="text-muted-foreground">Weighting still to come</dt><dd className="tnum font-medium text-foreground">{calc.remaining}%</dd></div>
      </dl>
      <div className="rounded-xl bg-brand-tint p-4" aria-live="polite">
        {calc.percent === null ? (
          <p className="text-[13.5px] text-brand">There is no assessment weight left in this unit.</p>
        ) : calc.percent > 100 ? (
          <p className="text-[13.5px] text-brand">A {calc.band.label} is no longer possible — you would need {calc.percent}% of the remaining work.</p>
        ) : (
          <p className="text-[13.5px] text-brand">You need about <strong className="tnum">{calc.percent}%</strong> on the remaining {calc.remaining}% of assessment to finish with a {calc.band.label}. The pass mark is {PASS_MARK}%.</p>
        )}
      </div>
      <p className="mt-3 text-[12px] text-muted-foreground">This is an estimate from released marks. Your final grade is decided by the unit&apos;s assessment rules and the board of examiners.</p>
    </section>
  );
}

export default function ResultsPage() {
  const { data } = usePortal();
  const student = data.student;
  const passed = useMemo(() => data.units.filter((u) => u.status === "passed" || u.status === "failed"), [data.units]);
  const enrolled = data.units.filter((u) => u.status === "enrolled");
  const [selectedCode, setSelectedCode] = useState(enrolled[0]?.code);
  const periods = useMemo(() => {
    const map = new Map<string, Unit[]>();
    passed.forEach((u) => {
      const key = `Year ${u.year} · Trimester ${u.period}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(u);
    });
    return [...map.entries()].reverse();
  }, [passed]);
  const selected = enrolled.find((u) => u.code === selectedCode) || enrolled[0];
  const selectedItems = data.assessments.filter((a) => a.unit_code === selected?.code);
  const selectedMark = selected ? unitMarkSoFar(data.assessments, selected.code) : null;
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="My study" title="Results" description="Completed grades, course GPA and what you need in what's left."
        actions={<StatusChip tone="good" icon={Award}>Course GPA {student.gpa.toFixed(1)} / 7</StatusChip>} />
      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
            <h2 className="mb-3 font-heading text-[15px] font-semibold text-foreground">This period — in progress</h2>
            <ul className="divide-y divide-border">
              {enrolled.map((u) => {
                const items = data.assessments.filter((a) => a.unit_code === u.code);
                const marked = items.filter((a) => a.mark != null);
                const earned = marked.reduce((n, a) => n + (Number(a.mark) / Number(a.out_of || 100)) * Number(a.weight || 0), 0);
                const weight = marked.reduce((n, a) => n + Number(a.weight || 0), 0);
                return (
                  <li key={u.code} className="flex flex-wrap items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] font-medium text-foreground">{u.code} · {u.title}</p>
                      <p className="text-[12px] text-muted-foreground">{weight ? `${earned.toFixed(1)} of ${weight}% marked` : "No marks released"}</p>
                    </div>
                    <StatusChip tone={statusTone("enrolled")}>In progress</StatusChip>
                  </li>
                );
              })}
            </ul>
          </section>
          {periods.map(([label, units]) => (
            <section key={label} className="rounded-2xl border border-border bg-card p-5 shadow-card">
              <h2 className="mb-3 font-heading text-[15px] font-semibold text-foreground">{label}</h2>
              <ul className="divide-y divide-border">
                {units.map((u) => (
                  <li key={u.code} className="flex flex-wrap items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] font-medium text-foreground">{u.code} · {u.title}</p>
                      <p className="text-[12px] text-muted-foreground">{u.credit_points} credit points · {u.type}</p>
                    </div>
                    <span className="tnum text-[13px] text-muted-foreground">{fmtNumber(u.mark)}%</span>
                    <StatusChip tone={GRADE_TONE[u.grade ?? ""] || "neutral"}>{u.grade}</StatusChip>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <div className="space-y-4">
          {selected && (
            <>
              <label className="block rounded-2xl border border-border bg-card p-4 text-[13px] font-medium text-foreground shadow-card">
                Unit
                <select value={selected.code} onChange={(e) => setSelectedCode(e.target.value)} className="mt-2 h-9 w-full rounded-md border border-border bg-card px-2 text-[13px]">
                  {enrolled.map((u) => <option key={u.code} value={u.code}>{u.code} · {u.title}</option>)}
                </select>
              </label>
              <WhatIf unit={selected} items={selectedItems} />
            </>
          )}
          <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
            <h2 className="mb-2 font-heading text-[15px] font-semibold text-foreground">Grade bands</h2>
            <ul className="space-y-1.5 text-[13px]">
              {GRADES.map((g) => (
                <li key={g.code} className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">{g.label} ({g.code})</span>
                  <span className="tnum font-medium text-foreground">{g.min}%+</span>
                </li>
              ))}
            </ul>
            {selected && selectedMark !== null && (
              <p className="mt-3 text-[12px] text-muted-foreground">You are currently on track for {gradeFor(selectedMark).label} in {selected.code} based on released marks ({selectedMark}%).</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
