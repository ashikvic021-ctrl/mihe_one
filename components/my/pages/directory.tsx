"use client";
import { useMemo, useState } from "react";
import { Contact, Mail, MapPin, Search } from "lucide-react";
import { EmptyState, PageHeader, StatusChip } from "@/components/my/kit";
import { Input } from "@/components/my/ui";
import { cn } from "@/lib/my/utils";
import { initials } from "@/lib/my/format";
import { PEOPLE } from "@/lib/my/directory";

export default function DirectoryPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const categories = ["all", ...new Set(PEOPLE.map((p) => p.category))];
  const list = useMemo(() => PEOPLE.filter((p) => category === "all" || p.category === category).filter((p) => `${p.name} ${p.role} ${p.team}`.toLowerCase().includes(query.toLowerCase())), [query, category]);
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Campus life" title="Directory" description="Find the right person at MIHE — teaching staff, student services and support teams." />
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-[220px] flex-1 sm:max-w-[320px]">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search people or teams" aria-label="Search the directory" className="pl-9" />
        </div>
        {categories.map((c) => (
          <button key={c} type="button" onClick={() => setCategory(c)} aria-pressed={category === c}
            className={cn("rounded-[4px] border px-3.5 py-1.5 text-[13px] font-medium transition-colors", category === c ? "border-brand bg-brand text-white" : "border-border bg-card text-muted-foreground hover:text-foreground")}>
            {c === "all" ? "Everyone" : c}
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <EmptyState icon={Contact} title="No matches">Try a different name, team or category.</EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((p) => (
            <li key={p.email + p.name} className="rounded-md border border-border bg-card p-4 shadow-card">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-tint text-[13px] font-bold text-brand">{initials(p.name)}</span>
                <div className="min-w-0">
                  <p className="font-heading text-[14px] font-semibold text-foreground">{p.name}</p>
                  <p className="truncate text-[12.5px] text-muted-foreground">{p.role}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <StatusChip tone="neutral">{p.team}</StatusChip>
                <StatusChip tone="info"><MapPin aria-hidden="true" className="h-3 w-3" /> {p.campus}</StatusChip>
              </div>
              <p className="mt-2 text-[12.5px] text-muted-foreground">{p.availability}</p>
              <a href={`mailto:${p.email}`} className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-brand hover:underline"><Mail aria-hidden="true" className="h-3.5 w-3.5" /> {p.email}</a>
            </li>
          ))}
        </ul>
      )}
      <p className="text-[12.5px] text-muted-foreground">Names, roles and email addresses are synthetic demo values for this portal preview.</p>
    </div>
  );
}
