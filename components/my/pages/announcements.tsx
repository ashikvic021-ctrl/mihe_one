"use client";
import { useMemo, useState } from "react";
import { ChevronDown, Megaphone, Pin } from "lucide-react";
import { usePortal } from "@/components/my/portal-context";
import { EmptyState, PageHeader, StatusChip } from "@/components/my/kit";
import { Button } from "@/components/my/ui";
import { cn } from "@/lib/my/utils";
import { ageLabel, fmtDate } from "@/lib/my/format";
import type { Announcement, Tone } from "@/lib/my/types";

const FILTERS = [
  { key: "all", label: "All" }, { key: "unread", label: "Unread" }, { key: "institution", label: "MIHE" },
  { key: "unit", label: "My units" }, { key: "community", label: "Communities" },
];
const TONE: Record<string, Tone> = { institution: "brand", unit: "info", community: "neutral" };

function AnnouncementRow({ item, onRead }: { item: Announcement; onRead: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <li className={cn("rounded-2xl border bg-card p-4 shadow-card transition-colors", item.read ? "border-border" : "border-brand/30 bg-brand-tint/40")}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            {item.pinned && <StatusChip tone="warn" icon={Pin}>Pinned</StatusChip>}
            <StatusChip tone={TONE[item.source_type] || "neutral"}>{item.source}</StatusChip>
            {!item.read && (
              <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-brand" />Unread
              </span>
            )}
          </div>
          <h3 className="font-heading text-[15.5px] font-semibold leading-snug text-foreground">{item.title}</h3>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">{ageLabel(item.date)} · {fmtDate(item.date)}</p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          {open ? "Hide" : "Read"}
          <ChevronDown aria-hidden="true" className={cn("transition-transform", open && "rotate-180")} />
        </Button>
      </div>
      {open && (
        <div className="mt-3 border-t border-border pt-3">
          <p className="text-[14px] leading-relaxed text-muted-foreground">{item.body}</p>
          {!item.read && <Button variant="outline" size="sm" className="mt-3" onClick={() => onRead(item.id)}>Mark as read</Button>}
        </div>
      )}
    </li>
  );
}

export default function AnnouncementsPage() {
  const { data, actions } = usePortal();
  const [filter, setFilter] = useState("all");
  const list = useMemo(() => {
    const filtered = data.announcements.filter((a) => (filter === "unread" ? !a.read : filter === "all" ? true : a.source_type === filter));
    return [...filtered].sort((a, b) => (a.pinned !== b.pinned ? (a.pinned ? -1 : 1) : b.date.localeCompare(a.date)));
  }, [data.announcements, filter]);
  const unread = data.announcements.filter((a) => !a.read).length;
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Home" title="Announcements" description="Everything MIHE, your units and your communities have posted, newest first."
        actions={<Button variant="outline" onClick={actions.markAllAnnouncementsRead} disabled={!unread}>Mark all as read</Button>}>
        {unread > 0 && <StatusChip tone="brand" className="mt-2">{unread} unread</StatusChip>}
      </PageHeader>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter announcements">
        {FILTERS.map((f) => (
          <button key={f.key} type="button" onClick={() => setFilter(f.key)} aria-pressed={filter === f.key}
            className={cn("rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors", filter === f.key ? "border-brand bg-brand text-white" : "border-border bg-card text-muted-foreground hover:text-foreground")}>
            {f.label}
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <EmptyState icon={Megaphone} title="Nothing here yet">There are no announcements for this filter. Try another filter, or check back later.</EmptyState>
      ) : (
        <ul className="space-y-3">{list.map((item) => <AnnouncementRow key={item.id} item={item} onRead={actions.markAnnouncementRead} />)}</ul>
      )}
    </div>
  );
}
