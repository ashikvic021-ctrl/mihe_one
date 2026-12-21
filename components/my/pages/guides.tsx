"use client";
import { useState } from "react";
import { BookOpen, ChevronDown, Clock } from "lucide-react";
import { PageHeader, StatusChip } from "@/components/my/kit";
import { cn } from "@/lib/my/utils";
import { GUIDES } from "@/lib/my/directory";

export default function GuidesPage() {
  const [open, setOpen] = useState<string | null>(GUIDES[0].title);
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Support" title="Guides" description="Short, plain-English explanations of the rules and steps that matter." />
      <ul className="space-y-3">
        {GUIDES.map((g) => {
          const expanded = open === g.title;
          return (
            <li key={g.title} className="rounded-2xl border border-border bg-card shadow-card">
              <button type="button" onClick={() => setOpen(expanded ? null : g.title)} aria-expanded={expanded} className="flex w-full items-start gap-3 p-4 text-left">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand"><BookOpen aria-hidden="true" className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block font-heading text-[14.5px] font-semibold text-foreground">{g.title}</span>
                  <span className="mt-0.5 block text-[13px] text-muted-foreground">{g.summary}</span>
                  <span className="mt-1.5 flex flex-wrap items-center gap-2">
                    <StatusChip tone="info">{g.category}</StatusChip>
                    <span className="inline-flex items-center gap-1 text-[12px] text-muted-foreground"><Clock aria-hidden="true" className="h-3.5 w-3.5" /> {g.minutes} min read</span>
                  </span>
                </span>
                <ChevronDown aria-hidden="true" className={cn("mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform", expanded && "rotate-180")} />
              </button>
              {expanded && (
                <ol className="space-y-2 border-t border-border px-4 py-3 text-[13.5px] leading-relaxed text-muted-foreground">
                  {g.steps.map((step, index) => (
                    <li key={step} className="flex gap-2"><span className="tnum font-semibold text-brand">{index + 1}.</span><span>{step}</span></li>
                  ))}
                </ol>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
