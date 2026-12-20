"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle, ListChecks, Plus, TriangleAlert } from "lucide-react";
import { usePortal } from "@/components/my/portal-context";
import { EmptyState, PageHeader, StatusChip } from "@/components/my/kit";
import { Button, Input } from "@/components/my/ui";
import { cn } from "@/lib/my/utils";
import { isOverdue } from "@/lib/my/derive";
import { countdownLabel, fmtDate } from "@/lib/my/format";
import type { Task } from "@/lib/my/types";

function PathwayStepper({ tasks }: { tasks: Task[] }) {
  const steps = tasks.filter((t) => t.pathway).sort((a, b) => (a.step || 0) - (b.step || 0));
  if (!steps.length) return null;
  const done = steps.filter((t) => t.status === "completed").length;
  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-[15px] font-semibold text-foreground">{steps[0].pathway}</h2>
        <span className="tnum text-[12.5px] font-semibold text-muted-foreground">{done} of {steps.length} complete</span>
      </div>
      <div className="mb-4 h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${(done / steps.length) * 100}%` }} />
      </div>
      <ol className="space-y-2">
        {steps.map((t) => {
          const complete = t.status === "completed";
          return (
            <li key={t.id} className="flex items-start gap-2.5">
              {complete ? <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-good" /> : <Circle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />}
              <div className="min-w-0">
                <p className={cn("text-[13.5px] font-medium", complete ? "text-muted-foreground line-through" : "text-foreground")}>Step {t.step}: {t.title}</p>
                {!complete && <p className="text-[12.5px] text-muted-foreground">{countdownLabel(t.due)}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function TaskRow({ task, onToggle }: { task: Task; onToggle: (id: string) => void }) {
  const overdue = isOverdue(task);
  return (
    <li className="rounded-xl border border-border bg-card p-4 shadow-card">
      <div className="flex items-start gap-3">
        <button type="button" onClick={() => onToggle(task.id)} aria-label={task.status === "completed" ? `Reopen ${task.title}` : `Complete ${task.title}`}
          className="mt-0.5 shrink-0 rounded-full text-muted-foreground transition-colors hover:text-brand">
          {task.status === "completed" ? <CheckCircle2 aria-hidden="true" className="h-5 w-5 text-good" /> : <Circle aria-hidden="true" className="h-5 w-5" />}
        </button>
        <div className="min-w-0 flex-1">
          <p className={cn("font-medium text-foreground", task.status === "completed" && "text-muted-foreground line-through")}>{task.title}</p>
          {task.detail && <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">{task.detail}</p>}
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {task.mandatory && <StatusChip tone="danger">Mandatory</StatusChip>}
            {task.important && !task.mandatory && <StatusChip tone="warn">Important</StatusChip>}
            {overdue && <StatusChip tone="danger" icon={TriangleAlert}>{countdownLabel(task.due)}</StatusChip>}
            <StatusChip tone="neutral">{task.source}</StatusChip>
            <StatusChip tone="neutral">{task.category}</StatusChip>
            <span className="text-[12.5px] text-muted-foreground">Due {fmtDate(task.due)}</span>
          </div>
        </div>
        {task.cta_label && task.cta_path && task.status !== "completed" && (
          <Button asChild variant="outline" size="sm" className="shrink-0">
            <Link href={task.cta_path}>{task.cta_label}<ArrowRight aria-hidden="true" /></Link>
          </Button>
        )}
      </div>
    </li>
  );
}

export default function TasksPage() {
  const { data, actions } = usePortal();
  const [tab, setTab] = useState("current");
  const [category, setCategory] = useState("all");
  const [draft, setDraft] = useState("");
  const categories = useMemo(() => ["all", ...new Set(data.tasks.map((t) => t.category).filter(Boolean))], [data.tasks]);
  const list = useMemo(() => data.tasks
    .filter((t) => (tab === "current" ? t.status !== "completed" : t.status === "completed"))
    .filter((t) => category === "all" || t.category === category)
    .sort((a, b) => (a.mandatory !== b.mandatory ? (a.mandatory ? -1 : 1) : a.due.localeCompare(b.due))), [data.tasks, tab, category]);
  const mandatoryOpen = data.tasks.filter((t) => t.mandatory && t.status !== "completed");
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    actions.addTask(draft);
    setDraft("");
  };
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Home" title="Tasks" description="What MIHE needs from you, plus your own study list — blockers first." />
      {mandatoryOpen.length > 0 && (
        <div className="rounded-xl border border-danger/30 bg-danger-soft p-4">
          <p className="flex items-center gap-2 font-semibold text-danger">
            <TriangleAlert aria-hidden="true" className="h-4 w-4" />
            {mandatoryOpen.length} mandatory {mandatoryOpen.length === 1 ? "task" : "tasks"} must be done first
          </p>
          <p className="mt-1 text-[13px] text-danger">Enrolment stays blocked until these are complete. Open each task to resolve it.</p>
        </div>
      )}
      <PathwayStepper tasks={data.tasks} />
      <form onSubmit={submit} className="flex gap-2">
        <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add a personal task, for example “Read ICT203 week 7 readings”" aria-label="New personal task" />
        <Button type="submit" disabled={!draft.trim()}><Plus aria-hidden="true" /> Add</Button>
      </form>
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-full border border-border bg-card p-1" role="tablist" aria-label="Task status">
          {[{ key: "current", label: "Current" }, { key: "completed", label: "Completed" }].map((t) => (
            <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
              className={cn("rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors", tab === t.key ? "bg-brand text-white" : "text-muted-foreground hover:text-foreground")}>
              {t.label}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-[13px] text-muted-foreground">
          Category
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="h-9 rounded-md border border-border bg-card px-2 text-[13px] text-foreground">
            {categories.map((c) => <option key={c} value={c}>{c === "all" ? "All categories" : c}</option>)}
          </select>
        </label>
      </div>
      {list.length === 0 ? (
        <EmptyState icon={ListChecks} title={tab === "current" ? "Nothing open" : "Nothing completed yet"}>
          {tab === "current" ? "You're up to date. New tasks appear here when MIHE or a unit needs something." : "Tasks you tick off will be listed here."}
        </EmptyState>
      ) : (
        <ul className="space-y-3">{list.map((task) => <TaskRow key={task.id} task={task} onToggle={actions.toggleTask} />)}</ul>
      )}
    </div>
  );
}
