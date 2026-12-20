"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ClipboardList, Lock, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { usePortal } from "@/components/my/portal-context";
import { PageHeader, StatusChip } from "@/components/my/kit";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger, Button,
} from "@/components/my/ui";
import { MAX_UNITS } from "@/lib/my/config";
import { daysUntil, fmtDate } from "@/lib/my/format";
import type { PortalData, Unit } from "@/lib/my/types";

function WithdrawDialog({ unit, data, onConfirm }: { unit: Unit; data: PortalData; onConfirm: (code: string) => void }) {
  const beforeCensus = (daysUntil(data.period.census) ?? -1) >= 0;
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-danger hover:text-danger">Withdraw</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Withdraw from {unit.code}?</AlertDialogTitle>
          <AlertDialogDescription>
            Census date is {fmtDate(data.period.census)} and the last date to withdraw without fail is {fmtDate(data.period.lastWithdraw)}.{" "}
            {beforeCensus
              ? `Withdrawing now removes ${unit.code} from your record and adjusts your fees.`
              : `Census has passed, so ${unit.code} will show as withdrawn without fail and its tuition stays charged.`}{" "}
            Registry is notified and confirms the change.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep the unit</AlertDialogCancel>
          <AlertDialogAction onClick={() => onConfirm(unit.code)}>Withdraw from {unit.code}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default function EnrolmentPage() {
  const { data, actions } = usePortal();
  const units = data.units;
  const next = data.planPeriods[0];
  const enrolled = units.filter((u) => u.status === "enrolled");
  const passedCodes = useMemo(() => new Set(units.filter((u) => u.status === "passed").map((u) => u.code)), [units]);
  const blockingTasks = data.tasks.filter((t) => t.mandatory && t.status !== "completed");
  const planned = units.filter((u) => u.status === "planned");
  const nextPeriodUnits = planned.filter((u) => u.period_id === next?.id);
  const otherPlanned = planned.filter((u) => u.period_id !== next?.id);
  const [swapTarget, setSwapTarget] = useState<Record<string, string>>({});
  const censusPassed = (daysUntil(data.period.census) ?? 0) < 0;
  const swapCandidates = planned.filter((u) => u.prerequisites.every((p) => passedCodes.has(p)));
  const order = (periodId: string) => data.planPeriods.findIndex((p) => p.id === periodId);
  const loadIn = (periodId: string) => units.filter((u) => u.period_id === periodId && u.status !== "withdrawn").length;

  const moveUnit = (unit: Unit, periodId: string) => {
    if (periodId === unit.period_id) return;
    const target = data.planPeriods.find((p) => p.id === periodId);
    const unmet = unit.prerequisites.filter((code) => {
      const prereq = units.find((u) => u.code === code);
      if (!prereq) return true;
      if (prereq.status === "passed" || prereq.status === "enrolled") return false;
      return order(prereq.period_id) >= order(periodId);
    });
    if (unmet.length) {
      toast.error(`${unit.code} can't move there`, { description: `It needs ${unmet.join(", ")} completed first, so it has to stay after that unit.` });
      return;
    }
    if (loadIn(periodId) >= MAX_UNITS) {
      toast.error(`${target?.label || "That period"} is full`, { description: `You can study at most ${MAX_UNITS} units in one trimester.` });
      return;
    }
    actions.moveUnit(unit.code, periodId);
  };

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="My study" title="Enrolment" description="Check this period's units, plan the next one, and withdraw or swap while the rules allow."
        actions={next ? <StatusChip tone="info">Next period · {next.name}</StatusChip> : undefined} />
      {blockingTasks.length > 0 && (
        <div className="rounded-xl border border-danger/30 bg-danger-soft p-4">
          <p className="flex items-center gap-2 font-semibold text-danger"><Lock aria-hidden="true" className="h-4 w-4" /> Enrolment is blocked</p>
          <p className="mt-1 text-[13px] text-danger">Complete your mandatory tasks first: {blockingTasks.map((t) => t.title).join("; ")}.</p>
          <Button asChild variant="outline" size="sm" className="mt-3 border-danger/40 text-danger">
            <Link href="/me/tasks">Open tasks <ArrowRight aria-hidden="true" /></Link>
          </Button>
        </div>
      )}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
        <h2 className="mb-1 font-heading text-[16px] font-semibold text-foreground">This period — {data.period.name}</h2>
        <p className="mb-4 text-[13px] text-muted-foreground">{enrolled.length} units · census date {fmtDate(data.period.census)}{censusPassed ? " (passed, so units can be withdrawn but not swapped)" : ""}</p>
        {enrolled.length === 0 ? (
          <p className="text-[13.5px] text-muted-foreground">You have no enrolled units this period.</p>
        ) : (
          <ul className="divide-y divide-border">
            {enrolled.map((u) => (
              <li key={u.code} className="py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-medium text-foreground">{u.code} · {u.title}</p>
                    <p className="text-[12px] text-muted-foreground">{u.credit_points} credit points · {u.type}</p>
                  </div>
                  <StatusChip tone="info">Enrolled</StatusChip>
                  <WithdrawDialog unit={u} data={data} onConfirm={actions.withdrawUnit} />
                </div>
                {censusPassed ? null : <div className="mt-2 flex flex-wrap items-center gap-2">
                  <label className="text-[12.5px] text-muted-foreground" htmlFor={`swap-${u.code}`}>Swap for</label>
                  <select id={`swap-${u.code}`} value={swapTarget[u.code] || ""} onChange={(e) => setSwapTarget((prev) => ({ ...prev, [u.code]: e.target.value }))}
                    className="h-8 rounded-md border border-border bg-card px-2 text-[12.5px]">
                    <option value="">Choose a planned unit</option>
                    {swapCandidates.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.title}</option>)}
                  </select>
                  <Button variant="outline" size="sm" disabled={!swapTarget[u.code]} onClick={() => { actions.swapUnit(u.code, swapTarget[u.code]); setSwapTarget((prev) => ({ ...prev, [u.code]: "" })); }}>Swap</Button>
                </div>}
              </li>
            ))}
          </ul>
        )}
      </section>
      {next && (
        <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-[16px] font-semibold text-foreground">Plan · {next.label}</h2>
            <StatusChip tone={nextPeriodUnits.length > MAX_UNITS ? "danger" : "good"}>{nextPeriodUnits.length} of {MAX_UNITS} units</StatusChip>
          </div>
          <p className="mb-4 text-[13px] text-muted-foreground">
            {data.period.next ? `Enrolment opens ${fmtDate(data.period.next.enrolmentOpens)}. ` : ""}Moving a unit checks prerequisites and the four unit load limit.
          </p>
          {nextPeriodUnits.length === 0 ? (
            <p className="text-[13.5px] text-muted-foreground">Nothing planned for this period yet — add a unit below.</p>
          ) : (
            <ul className="space-y-3">
              {nextPeriodUnits.map((u) => (
                <li key={u.code} className="rounded-xl border border-border p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] font-medium text-foreground">{u.code} · {u.title}</p>
                      <p className="text-[12px] text-muted-foreground">{u.type} · prerequisites: {u.prerequisites.join(", ") || "none"}</p>
                    </div>
                    <select aria-label={`Move ${u.code} to another trimester`} value={u.period_id} onChange={(e) => moveUnit(u, e.target.value)} className="h-8 rounded-md border border-border bg-card px-2 text-[12.5px]">
                      {data.planPeriods.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                    </select>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {otherPlanned.length > 0 && (
            <div className="mt-4 border-t border-border pt-4">
              <h3 className="mb-2 text-[13px] font-semibold text-foreground">Add a planned unit</h3>
              <ul className="space-y-2">
                {otherPlanned.map((u) => (
                  <li key={u.code} className="flex flex-wrap items-center gap-2">
                    <span className="min-w-0 flex-1 text-[13px] text-foreground">{u.code} · {u.title}<span className="ml-1 text-[12px] text-muted-foreground">(Year {u.year} T{u.period})</span></span>
                    <Button variant="outline" size="sm" onClick={() => moveUnit(u, next.id)}>Add here</Button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
        <h2 className="mb-2 flex items-center gap-2 font-heading text-[15px] font-semibold text-foreground"><ClipboardList aria-hidden="true" className="h-4 w-4 text-brand" /> Before you confirm</h2>
        <ul className="space-y-1.5 text-[13px] text-muted-foreground">
          <li>· Each trimester allows at most {MAX_UNITS} units.</li>
          <li>· A unit can only move after every prerequisite is completed or studied earlier.</li>
          <li>· Withdrawing before the census date removes the unit from your record and adjusts your fees.</li>
        </ul>
        {blockingTasks.length > 0 ? (
          <p className="mt-3 flex items-center gap-2 text-[13px] font-medium text-danger"><TriangleAlert aria-hidden="true" className="h-4 w-4" /> Clear your mandatory tasks to unlock confirmation.</p>
        ) : (
          <Button className="mt-3" onClick={actions.confirmEnrolment} disabled={!nextPeriodUnits.length}>Confirm enrolment for {next?.name ?? "next period"} <ArrowRight aria-hidden="true" /></Button>
        )}
      </section>
    </div>
  );
}
