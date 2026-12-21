"use client";
import { HeartPulse, Lock, Phone, Smile } from "lucide-react";
import { usePortal } from "@/components/my/portal-context";
import { PageHeader, StatusChip } from "@/components/my/kit";
import { Button } from "@/components/my/ui";
import { cn } from "@/lib/my/utils";
import { fmtDate } from "@/lib/my/format";

const MOODS = [
  { value: 1, label: "Very low" }, { value: 2, label: "Low" }, { value: 3, label: "Okay" }, { value: 4, label: "Good" }, { value: 5, label: "Great" },
];

export default function WellbeingPage() {
  const { data, actions } = usePortal();
  const checkins = data.wellbeing;
  const lastTwo = checkins.slice(0, 2);
  const needsSupport = lastTwo.length === 2 && lastTwo.every((c) => c.mood <= 2);
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Support" title="Wellbeing" description="A quick, private check-in. Only you can see these entries." actions={<StatusChip tone="info" icon={Lock}>Private</StatusChip>} />
      <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
        <h2 className="mb-1 font-heading text-[16px] font-semibold text-foreground">How are you going this week?</h2>
        <p className="mb-4 text-[13px] text-muted-foreground">One tap, no explanation needed.</p>
        <div className="flex flex-wrap gap-2">
          {MOODS.map((mood) => (
            <button key={mood.value} type="button" onClick={() => actions.checkInWellbeing(mood.value)}
              className="flex w-[104px] flex-col items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-3 text-[13px] font-medium text-muted-foreground transition-colors hover:border-brand hover:bg-brand-tint hover:text-brand">
              <Smile aria-hidden="true" className={cn("h-6 w-6", mood.value >= 4 ? "text-good" : mood.value === 3 ? "text-warn" : "text-danger")} />
              {mood.label}
            </button>
          ))}
        </div>
        {checkins.length > 0 && (
          <div className="mt-4 border-t border-border pt-4">
            <h3 className="mb-2 text-[13px] font-semibold text-foreground">Recent check-ins</h3>
            <ul className="flex flex-wrap gap-2">
              {checkins.slice(0, 8).map((c) => (
                <li key={c.id}><StatusChip tone={c.mood >= 4 ? "good" : c.mood === 3 ? "warn" : "danger"}>{MOODS.find((m) => m.value === c.mood)?.label} · {fmtDate(c.date, { year: false })}</StatusChip></li>
              ))}
            </ul>
          </div>
        )}
      </section>
      {needsSupport && (
        <section className="rounded-2xl border border-info/30 bg-info-soft p-5">
          <h2 className="flex items-center gap-2 font-heading text-[15px] font-semibold text-info"><HeartPulse aria-hidden="true" className="h-4 w-4" /> Want to talk to someone?</h2>
          <p className="mt-1 text-[13px] text-info">You&apos;ve logged a low week twice in a row. Counselling is free, confidential and available on both campuses.</p>
          <Button size="sm" className="mt-3" onClick={actions.bookCounselling}>Ask for a counselling appointment</Button>
        </section>
      )}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
        <h2 className="mb-2 font-heading text-[15px] font-semibold text-foreground">If you need help now</h2>
        <ul className="space-y-2 text-[13.5px] text-muted-foreground">
          <li className="flex items-start gap-2"><Phone aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-brand" />Campus security is available 24 hours for anyone on campus.</li>
          <li>· MIHE counselling appointments are usually available within two business days.</li>
          <li>· In an emergency, call emergency services. This portal does not contact anyone for you.</li>
        </ul>
        {!needsSupport && <Button size="sm" variant="outline" className="mt-3" onClick={actions.bookCounselling}>Ask for a counselling appointment</Button>}
      </section>
    </div>
  );
}
