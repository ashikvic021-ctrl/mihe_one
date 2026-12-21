"use client";
import { useMemo, useState } from "react";
import { FileText, Star } from "lucide-react";
import { usePortal } from "@/components/my/portal-context";
import { EmptyState, PageHeader, StatusChip, statusTone } from "@/components/my/kit";
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Textarea } from "@/components/my/ui";
import { useStored } from "@/components/use-stored";
import { cn } from "@/lib/my/utils";
import { fmtDate } from "@/lib/my/format";
import { FORM_CATALOGUE, type FormKind } from "@/lib/my/forms";
import type { FormRequest } from "@/lib/my/types";

const STAGES = ["Submitted", "In review", "More information needed", "Decided"];

function Tracker({ submission }: { submission: FormRequest }) {
  const currentIndex = STAGES.findIndex((s) => s === submission.status);
  return (
    <ol className="mt-3 space-y-2 border-l border-border pl-4">
      {STAGES.map((stage, index) => {
        const entry = [...submission.history].reverse().find((h) => h.status === stage);
        const active = index === currentIndex;
        return (
          <li key={stage} className="relative">
            <span className={cn("absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2", entry ? "border-brand bg-brand" : "border-border bg-card")} aria-hidden="true" />
            <p className={cn("text-[13px] font-medium", active ? "text-brand" : entry ? "text-foreground" : "text-muted-foreground")}>
              {stage}{active && <span className="sr-only"> (current)</span>}
              {entry && <span className="ml-2 text-[12px] font-normal text-muted-foreground">{fmtDate(entry.date)}</span>}
            </p>
            {entry?.note && <p className="text-[12.5px] text-muted-foreground">{entry.note}</p>}
          </li>
        );
      })}
    </ol>
  );
}

export default function FormsPage() {
  const { data, actions } = usePortal();
  const [tab, setTab] = useState("available");
  const [starredRaw, setStarredRaw] = useStored("mihe-me-starred-forms", "Special consideration|Payment plan");
  const starred = useMemo(() => new Set(starredRaw.split("|").filter(Boolean)), [starredRaw]);
  const [draftsRaw, setDraftsRaw] = useStored("mihe-me-form-drafts", "");
  const drafts = useMemo(() => FORM_CATALOGUE.filter((f) => draftsRaw.split("|").includes(f.name)), [draftsRaw]);
  const setDrafts = (names: string[]) => setDraftsRaw(names.join("|"));
  const [active, setActive] = useState<FormKind | null>(null);
  const [reason, setReason] = useState("");
  const submitted = data.forms;
  const [reply, setReply] = useState<Record<string, string>>({});

  const toggleStar = (name: string) => {
    const next = new Set(starred);
    if (next.has(name)) next.delete(name); else next.add(name);
    setStarredRaw([...next].join("|"));
  };
  const submit = () => {
    if (!active) return;
    actions.submitForm(active.name, reason);
    setDrafts(drafts.map((d) => d.name).filter((n) => n !== active.name));
    setActive(null);
    setReason("");
    setTab("submitted");
  };
  const ordered = [...FORM_CATALOGUE].sort((a, b) => Number(starred.has(b.name)) - Number(starred.has(a.name)));
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="My records" title="Forms and requests" description="Start an official request and follow it through to a decision." />
      <div className="inline-flex rounded-full border border-border bg-card p-1" role="tablist" aria-label="Form states">
        {[{ key: "available", label: "Available" }, { key: "drafts", label: `Drafts${drafts.length ? ` (${drafts.length})` : ""}` }, { key: "submitted", label: `Submitted${submitted.length ? ` (${submitted.length})` : ""}` }].map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
            className={cn("rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors", tab === t.key ? "bg-brand text-white" : "text-muted-foreground hover:text-foreground")}>{t.label}</button>
        ))}
      </div>
      {tab === "available" && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {ordered.map((form) => (
            <div key={form.name} className="flex flex-col rounded-2xl border border-border bg-card p-4 shadow-card">
              <div className="mb-2 flex items-start justify-between gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-tint text-brand"><FileText aria-hidden="true" className="h-4 w-4" /></span>
                <button type="button" onClick={() => toggleStar(form.name)} aria-label={starred.has(form.name) ? `Unstar ${form.name}` : `Star ${form.name}`} aria-pressed={starred.has(form.name)}
                  className={cn("rounded-full p-1.5 transition-colors", starred.has(form.name) ? "text-warn" : "text-muted-foreground hover:text-foreground")}>
                  <Star aria-hidden="true" className="h-4 w-4" fill={starred.has(form.name) ? "currentColor" : "none"} />
                </button>
              </div>
              <h3 className="font-heading text-[14.5px] font-semibold text-foreground">{form.name}</h3>
              <p className="mb-3 mt-1 flex-1 text-[13px] leading-relaxed text-muted-foreground">{form.description}</p>
              <p className="mb-3 text-[11.5px] text-muted-foreground">Goes to {form.team}</p>
              <Button size="sm" variant="outline" onClick={() => { if (!drafts.some((d) => d.name === form.name)) setDrafts([...drafts.map((d) => d.name), form.name]); setActive(form); setReason(""); }}>Start</Button>
            </div>
          ))}
        </div>
      )}
      {tab === "drafts" && (
        drafts.length === 0 ? (
          <EmptyState icon={FileText} title="No drafts">Forms you start but don&apos;t submit will wait here.</EmptyState>
        ) : (
          <ul className="space-y-3">
            {drafts.map((d) => (
              <li key={d.name} className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-card">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-foreground">{d.name}</p>
                  <p className="text-[12.5px] text-muted-foreground">{d.description}</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => setDrafts(drafts.map((x) => x.name).filter((n) => n !== d.name))}>Discard</Button>
                <Button size="sm" onClick={() => { setActive(d); setReason(""); }}>Continue</Button>
              </li>
            ))}
          </ul>
        )
      )}
      {tab === "submitted" && (
        <div className="space-y-4">
          {submitted.length === 0 ? (
            <EmptyState icon={FileText} title="Nothing submitted yet">Once you submit a request, its tracker appears here.</EmptyState>
          ) : submitted.map((s) => (
            <section key={s.id} className="rounded-2xl border border-border bg-card p-5 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-heading text-[15.5px] font-semibold text-foreground">{s.form_name}</h2>
                  <p className="text-[12.5px] text-muted-foreground">Submitted {fmtDate(s.submitted_date)} · expected {s.expected}</p>
                </div>
                <StatusChip tone={statusTone(s.status)}>{s.status}</StatusChip>
              </div>
              <Tracker submission={s} />
              {s.status === "More information needed" && (
                <form className="mt-4 flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); actions.replyToForm(s.id, reply[s.id] || ""); setReply((r) => ({ ...r, [s.id]: "" })); }}>
                  <label htmlFor={`reply-${s.id}`} className="sr-only">Reply to Student Administration</label>
                  <Textarea id={`reply-${s.id}`} rows={2} value={reply[s.id] || ""} onChange={(e) => setReply((r) => ({ ...r, [s.id]: e.target.value }))} placeholder="Add the information they asked for" />
                  <Button type="submit" disabled={!(reply[s.id] || "").trim()} className="sm:self-end">Send reply</Button>
                </form>
              )}
            </section>
          ))}
        </div>
      )}
      <Dialog open={Boolean(active)} onOpenChange={(open) => !open && setActive(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{active?.name}</DialogTitle>
            <DialogDescription>Tell {active?.team ?? "Student Administration"} what you need. Submitting logs a request they will reply to in this portal.</DialogDescription>
          </DialogHeader>
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Add the details for your request" aria-label="Request details" rows={4} />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setActive(null)}>Save for later</Button>
            <Button onClick={submit} disabled={reason.trim().length < 5}>Submit request</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
