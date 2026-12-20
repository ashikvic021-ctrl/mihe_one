"use client";
import { useMemo, useState } from "react";
import { DoorOpen, Monitor, Volume2 } from "lucide-react";
import { usePortal } from "@/components/my/portal-context";
import { EmptyState, PageHeader, StatusChip } from "@/components/my/kit";
import { Button } from "@/components/my/ui";
import { cn } from "@/lib/my/utils";
import type { StudySpace } from "@/lib/my/types";

const FILTERS: { key: "bookable" | "quiet" | "computers"; label: string }[] = [
  { key: "bookable", label: "Bookable" }, { key: "quiet", label: "Quiet" }, { key: "computers", label: "Computers" },
];

export default function StudySpacesPage() {
  const { data, actions } = usePortal();
  const [filters, setFilters] = useState<(keyof StudySpace)[]>([]);
  const spaces = useMemo(() => data.studySpaces.filter((s) => filters.every((f) => s[f])), [data.studySpaces, filters]);
  const toggle = (key: keyof StudySpace) => setFilters((prev) => (prev.includes(key) ? prev.filter((f) => f !== key) : [...prev, key]));
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Campus life" title="Study spaces" description="Live availability across both campuses. A booking holds one seat for the next hour." />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter study spaces">
        {FILTERS.map((f) => (
          <button key={f.key} type="button" onClick={() => toggle(f.key)} aria-pressed={filters.includes(f.key)}
            className={cn("rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors", filters.includes(f.key) ? "border-brand bg-brand text-white" : "border-border bg-card text-muted-foreground hover:text-foreground")}>{f.label}</button>
        ))}
      </div>
      {spaces.length === 0 ? (
        <EmptyState icon={DoorOpen} title="No spaces match those filters">Turn a filter off to see more spaces.</EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {spaces.map((s) => {
            const free = Math.max(0, s.seats - s.occupied);
            const percent = Math.round((s.occupied / s.seats) * 100);
            return (
              <li key={s.id} className="rounded-2xl border border-border bg-card p-4 shadow-card">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-heading text-[14.5px] font-semibold text-foreground">{s.name}</h2>
                    <p className="text-[12.5px] text-muted-foreground">{s.campus} campus</p>
                  </div>
                  <StatusChip tone={free === 0 ? "danger" : percent > 80 ? "warn" : "good"}>{free === 0 ? "Full" : `${free} free`}</StatusChip>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className={cn("h-full rounded-full", percent > 80 ? "bg-warn" : "bg-good")} style={{ width: `${percent}%` }} /></div>
                <p className="tnum mt-1 text-[12px] text-muted-foreground">{s.occupied} of {s.seats} seats in use</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {s.quiet && <StatusChip tone="info"><Volume2 aria-hidden="true" className="h-3 w-3" /> Quiet</StatusChip>}
                  {s.computers && <StatusChip tone="neutral"><Monitor aria-hidden="true" className="h-3 w-3" /> Computers</StatusChip>}
                  {s.bookable && <StatusChip tone="good">Bookable</StatusChip>}
                  {s.booked && <StatusChip tone="brand">Your seat until {s.booked}</StatusChip>}
                </div>
                {s.booked ? (
                  <Button size="sm" variant="outline" className="mt-3" onClick={() => actions.bookStudySpace(s.id)}>Cancel my booking</Button>
                ) : (
                  <Button size="sm" className="mt-3" disabled={!s.bookable || free === 0} onClick={() => actions.bookStudySpace(s.id)}>{free === 0 ? "No seats" : s.bookable ? "Book a seat" : "Drop in only"}</Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
