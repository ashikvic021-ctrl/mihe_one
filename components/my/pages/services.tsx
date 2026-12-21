"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search, Star, Wrench } from "lucide-react";
import { toast } from "sonner";
import { useUi } from "@/components/my/portal-context";
import { EmptyState, PageHeader, StatusChip } from "@/components/my/kit";
import { Button, Input } from "@/components/my/ui";
import { useStored } from "@/components/use-stored";
import { cn } from "@/lib/my/utils";
import { SERVICES, type Service } from "@/lib/my/directory";

export default function ServicesPage() {
  const { ask } = useUi();
  const [query, setQuery] = useState("");
  const [pinnedRaw, setPinnedRaw] = useStored("mihe-me-pinned-services", "Library");
  const pinned = useMemo(() => new Set(pinnedRaw.split("|").filter(Boolean)), [pinnedRaw]);
  const grouped = useMemo(() => {
    const map = new Map<string, Service[]>();
    SERVICES.filter((s) => `${s.name} ${s.description} ${s.category}`.toLowerCase().includes(query.toLowerCase())).forEach((s) => {
      if (!map.has(s.category)) map.set(s.category, []);
      map.get(s.category)!.push(s);
    });
    return [...map.entries()];
  }, [query]);
  const togglePin = (name: string) => {
    const next = new Set(pinned);
    if (next.has(name)) next.delete(name); else next.add(name);
    setPinnedRaw([...next].join("|"));
    toast.success("Sidebar shortcuts updated");
  };
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Support" title="Services and tools" description="Everything MIHE offers, grouped by what you need. Star a service to pin it to your sidebar." />
      <div className="relative max-w-[360px]">
        <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search services" aria-label="Search services" className="pl-9" />
      </div>
      {grouped.length === 0 ? (
        <EmptyState icon={Wrench} title="No services match">Try a different word, like “library”, “visa” or “careers”.</EmptyState>
      ) : grouped.map(([category, items]) => (
        <section key={category}>
          <h2 className="mb-3 font-heading text-[16px] font-semibold text-foreground">{category}</h2>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((s) => {
              const Icon = s.icon;
              return (
                <li key={s.name} className="flex flex-col rounded-2xl border border-border bg-card p-4 shadow-card">
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-tint text-brand"><Icon aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} /></span>
                    <button type="button" onClick={() => togglePin(s.name)} aria-label={pinned.has(s.name) ? `Unpin ${s.name}` : `Pin ${s.name}`} aria-pressed={pinned.has(s.name)}
                      className={cn("rounded-full p-1.5", pinned.has(s.name) ? "text-warn" : "text-muted-foreground hover:text-foreground")}>
                      <Star aria-hidden="true" className="h-4 w-4" fill={pinned.has(s.name) ? "currentColor" : "none"} />
                    </button>
                  </div>
                  <h3 className="font-heading text-[14px] font-semibold text-foreground">{s.name}</h3>
                  <p className="mb-2 mt-1 flex-1 text-[13px] leading-relaxed text-muted-foreground">{s.description}</p>
                  <StatusChip tone="neutral">{s.hours}</StatusChip>
                  <div className="mt-3">
                    {s.href === "/me/ask" ? (
                      <Button size="sm" variant="outline" onClick={() => ask()}>Ask a question</Button>
                    ) : (
                      <Button asChild size="sm" variant="outline"><Link href={s.href}>Open <ArrowUpRight aria-hidden="true" /></Link></Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
