"use client";
import { useMemo } from "react";
import Link from "next/link";
import { ExternalLink, FileCheck2 } from "lucide-react";
import { usePortal } from "@/components/my/portal-context";
import { EmptyState, PageHeader, StatusChip, statusTone } from "@/components/my/kit";
import { Button } from "@/components/my/ui";
import { assessmentScore } from "@/lib/my/derive";
import { countdownLabel, fmtDate } from "@/lib/my/format";
import type { Assessment, Unit } from "@/lib/my/types";

const STATUS_LABEL: Record<string, string> = { upcoming: "Upcoming", due: "Due soon", submitted: "Submitted", marked: "Marked" };

function UnitCard({ unit, items }: { unit: Unit; items: Assessment[] }) {
  const score = assessmentScore(items);
  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-heading text-[15.5px] font-semibold text-foreground">{unit.code} · {unit.title}</h2>
          <p className="text-[12.5px] text-muted-foreground">{score.percent != null ? `${score.percent}% so far across ${score.weight}% of the unit` : "No marks released yet"}</p>
        </div>
        {unit.lms_url && (
          <Button asChild variant="ghost" size="sm"><a href={unit.lms_url} target="_blank" rel="noreferrer">LMS <ExternalLink aria-hidden="true" /></a></Button>
        )}
      </div>
      <div className="mb-3 h-2 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${score.weight}% of the unit marked`}>
        <div className="h-full rounded-full bg-brand" style={{ width: `${score.weight}%` }} />
      </div>
      <ul className="divide-y divide-border">
        {items.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 first:pt-0 last:pb-0">
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-medium text-foreground">{a.title}</p>
              <p className="text-[12px] text-muted-foreground">{a.type} · {a.weight}% weighting · due {fmtDate(a.due)}</p>
            </div>
            <StatusChip tone={statusTone(a.status) === "neutral" ? "info" : statusTone(a.status)}>{STATUS_LABEL[a.status] || a.status}</StatusChip>
            {a.mark != null ? <span className="tnum text-[13px] font-semibold text-foreground">{a.mark} / {a.out_of || 100}</span> : <span className="text-[12.5px] text-muted-foreground">{countdownLabel(a.due)}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function AssessmentsPage() {
  const { data } = usePortal();
  const grouped = useMemo(() => data.units.filter((u) => u.status === "enrolled")
    .map((unit) => ({ unit, items: data.assessments.filter((a) => a.unit_code === unit.code).sort((a, b) => a.due.localeCompare(b.due)) }))
    .filter((g) => g.items.length > 0), [data.units, data.assessments]);
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="My study" title="Assessments" description="Every assessment item this study period, with weighting, due date and mark."
        actions={<Button asChild variant="outline"><Link href="/me/results">Results and what-if</Link></Button>} />
      {grouped.length === 0 ? (
        <EmptyState icon={FileCheck2} title="No assessments yet">Assessment items appear here once your units publish them.</EmptyState>
      ) : (
        <div className="space-y-5">{grouped.map((g) => <UnitCard key={g.unit.code} unit={g.unit} items={g.items} />)}</div>
      )}
    </div>
  );
}
