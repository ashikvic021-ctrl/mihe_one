"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Check, EyeOff, LayoutGrid, Lock, Maximize2, MoreHorizontal, Plus, RefreshCw, RotateCcw, Search, SlidersHorizontal, Star } from "lucide-react";
import { toast } from "sonner";
import { usePortal } from "@/components/my/portal-context";
import {
  Button, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, Input,
} from "@/components/my/ui";
import { cn } from "@/lib/my/utils";
import { DEFAULT_LAYOUT, NEXT_SIZE, QUICK_LINKS, SIZE_CLASS, SIZE_LABEL, WIDGETS, WIDGET_MAP, normaliseLayout, type WidgetDef } from "@/lib/my/nav";
import type { WidgetLayoutItem, WidgetSize } from "@/lib/my/types";
import { RENDERERS } from "@/components/my/widgets";

export function QuickLinks() {
  const { data, actions } = usePortal();
  const starred = data.student.starred_links;
  return (
    <section aria-labelledby="quick-links-heading">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h2 id="quick-links-heading" className="font-heading text-[15px] font-semibold text-foreground">Quick links</h2>
        <p className="text-[11.5px] text-muted-foreground">Star a link to pin it to your sidebar</p>
      </div>
      <ul className="flex flex-wrap gap-2">
        {QUICK_LINKS.map((link) => {
          const Icon = link.icon;
          const isStarred = starred.includes(link.key);
          const label = <><Icon className="h-3.5 w-3.5" aria-hidden="true" />{link.label}</>;
          const cls = "flex items-center gap-1.5 py-2 pl-3 pr-2 text-[12.5px] font-medium text-foreground hover:text-brand";
          return (
            <li key={link.key} className={cn("flex items-center rounded-full border bg-card shadow-sm transition-colors", isStarred ? "border-brand/40" : "border-border")}>
              {link.external ? <a href={link.to} target="_blank" rel="noreferrer" className={cls}>{label}</a> : <Link href={link.to} className={cls}>{label}</Link>}
              <button type="button" onClick={() => actions.starQuickLink(link.key)} aria-pressed={isStarred} aria-label={`${isStarred ? "Unstar" : "Star"} ${link.label}`} className="py-2 pl-0.5 pr-2.5">
                <Star className={cn("h-3.5 w-3.5", isStarred ? "fill-brand text-brand" : "text-muted-foreground/60")} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function WidgetCard({ meta, size, locked, canUp, canDown, onRefresh, onResize, onMove, onHide, children }: {
  meta: WidgetDef; size: WidgetSize; locked: boolean; canUp: boolean; canDown: boolean; onRefresh: () => void; onResize: () => void; onMove: (dir: "up" | "down") => void; onHide: () => void; children: React.ReactNode;
}) {
  const Icon = meta.icon;
  return (
    <section aria-label={meta.name} className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-card">
      <header className="flex items-center gap-2 px-4 pb-2 pt-3.5">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-brand-tint text-brand"><Icon className="h-3.5 w-3.5" aria-hidden="true" /></span>
        <h3 className="min-w-0 flex-1 truncate font-heading text-[13.5px] font-semibold text-foreground">{meta.name}</h3>
        {locked && <span title="Required widget" className="text-muted-foreground/60"><Lock className="h-3.5 w-3.5" aria-label="Required widget" /></span>}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" aria-label={`Options for ${meta.name}`}>
              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuLabel className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{meta.name}</DropdownMenuLabel>
            <DropdownMenuItem onSelect={onRefresh}><RefreshCw aria-hidden="true" /> Refresh</DropdownMenuItem>
            <DropdownMenuItem onSelect={onResize}><Maximize2 aria-hidden="true" /> Resize · {SIZE_LABEL[size]}</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => onMove("up")} disabled={!canUp}><ArrowUp aria-hidden="true" /> Move up</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onMove("down")} disabled={!canDown}><ArrowDown aria-hidden="true" /> Move down</DropdownMenuItem>
            <DropdownMenuItem onSelect={onHide} disabled={locked}><EyeOff aria-hidden="true" /> {locked ? "Required — can't hide" : "Hide widget"}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>
      <div className="flex-1 px-4 pb-4">{children}</div>
    </section>
  );
}

const FILTERS = ["All", "Added", "Not added"];

function WidgetLibrary({ open, onOpenChange, layout, onToggle, onReset }: { open: boolean; onOpenChange: (o: boolean) => void; layout: WidgetLayoutItem[]; onToggle: (id: string, add: boolean) => void; onReset: () => void }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const isAdded = (id: string) => !(layout.find((r) => r.widget === id)?.hidden ?? false);
  const rows = WIDGETS.filter((w) => `${w.name} ${w.description}`.toLowerCase().includes(query.trim().toLowerCase()) && (filter === "All" || (filter === "Added" ? isAdded(w.id) : !isAdded(w.id))));
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-[calc(100vw-1.5rem)] max-w-2xl gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle className="font-heading text-[17px] font-semibold">Customise your dashboard</DialogTitle>
          <DialogDescription className="text-[12.5px]">Add, remove and rearrange widgets. Required widgets stay on your dashboard.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 border-b border-border px-5 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search widgets" className="h-9 pl-9" aria-label="Search widgets" />
          </div>
          <div className="flex items-center gap-1.5">
            {FILTERS.map((f) => (
              <button key={f} type="button" onClick={() => setFilter(f)} aria-pressed={filter === f}
                className={cn("rounded-full border px-2.5 py-1 text-[12px] font-semibold transition-colors", filter === f ? "border-brand bg-brand text-white" : "border-border bg-card text-muted-foreground hover:border-brand/40 hover:text-foreground")}>{f}</button>
            ))}
          </div>
        </div>
        <div className="scrollbar-slim max-h-[46vh] overflow-y-auto px-2 py-2">
          {rows.length === 0 ? (
            <p className="px-4 py-8 text-center text-[13px] text-muted-foreground">No widgets match that search.</p>
          ) : (
            <ul>
              {rows.map((w) => {
                const Icon = w.icon;
                const added = isAdded(w.id);
                return (
                  <li key={w.id} className="flex items-start gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-muted/60">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-brand"><Icon className="h-4 w-4" aria-hidden="true" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 font-heading text-[13.5px] font-semibold text-foreground">
                        {w.name}
                        {w.required && <span className="inline-flex items-center gap-1 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground"><Lock className="h-2.5 w-2.5" aria-hidden="true" /> Required</span>}
                      </p>
                      <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">{w.description}</p>
                    </div>
                    <div className="shrink-0 pt-0.5">
                      {w.required ? (
                        <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-muted-foreground"><Check className="h-3.5 w-3.5" aria-hidden="true" /> Always on</span>
                      ) : (
                        <Button size="sm" variant={added ? "outline" : "default"} className="h-7 rounded-full px-2.5 text-[11.5px]" onClick={() => onToggle(w.id, !added)} aria-pressed={added} aria-label={`${added ? "Remove" : "Add"} ${w.name}`}>
                          {added ? "Remove" : <><Plus className="h-3 w-3" aria-hidden="true" /> Add</>}
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-3">
          <Button variant="ghost" size="sm" className="text-[12.5px]" onClick={() => { onReset(); setQuery(""); setFilter("All"); }}><RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Reset to default</Button>
          <Button size="sm" className="rounded-full px-4 text-[12.5px]" onClick={() => onOpenChange(false)}>Done</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function WidgetGrid() {
  const { data, actions } = usePortal();
  const layout = useMemo(() => normaliseLayout(data.widgetLayout), [data.widgetLayout]);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const persist = (next: WidgetLayoutItem[]) => actions.setWidgetLayout(next.map((r, i) => ({ ...r, order: i })));
  const visible = layout.filter((r) => !r.hidden);
  const move = (id: string, dir: "up" | "down") => {
    const ids = visible.map((r) => r.widget);
    const index = ids.indexOf(id);
    const target = dir === "up" ? index - 1 : index + 1;
    if (index < 0 || target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    const hidden = layout.filter((r) => r.hidden);
    persist([...ids.map((w) => layout.find((r) => r.widget === w)!), ...hidden]);
  };
  return (
    <section aria-labelledby="widgets-heading">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <LayoutGrid className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <h2 id="widgets-heading" className="font-heading text-[15px] font-semibold text-foreground">Your dashboard</h2>
          <span className="tnum rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">{visible.length} widgets</span>
        </div>
        <button type="button" onClick={() => setLibraryOpen(true)} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-[12px] font-semibold text-foreground transition-colors hover:border-brand/50 hover:text-brand">
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" /> Customise dashboard
        </button>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {visible.map((row, index) => {
          const meta = WIDGET_MAP[row.widget];
          const Renderer = RENDERERS[row.widget];
          if (!meta || !Renderer) return null;
          return (
            <div key={row.widget} className={cn("rise", SIZE_CLASS[row.size])} style={{ animationDelay: `${index * 40}ms` }}>
              <WidgetCard meta={meta} size={row.size} locked={meta.required} canUp={index > 0} canDown={index < visible.length - 1}
                onRefresh={() => { actions.refresh(); toast.success(`${meta.name} refreshed`); }}
                onResize={() => persist(layout.map((r) => (r.widget === row.widget ? { ...r, size: NEXT_SIZE[r.size] || "sm" } : r)))}
                onMove={(dir) => move(row.widget, dir)}
                onHide={() => persist(layout.map((r) => (r.widget === row.widget ? { ...r, hidden: true } : r)))}>
                <Renderer />
              </WidgetCard>
            </div>
          );
        })}
      </div>
      <WidgetLibrary open={libraryOpen} onOpenChange={setLibraryOpen} layout={layout}
        onToggle={(id, add) => persist(layout.map((r) => (r.widget === id ? { ...r, hidden: !add } : r)))} onReset={() => persist(DEFAULT_LAYOUT)} />
    </section>
  );
}
