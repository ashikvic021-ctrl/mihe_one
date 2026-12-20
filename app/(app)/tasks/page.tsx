import { redirect } from "next/navigation";
import { Bot } from "lucide-react";
import { requireUser, has } from "@/lib/auth/session";
import { listTasks, staffDirectory } from "@/lib/services/work";
import { Empty, Field, PageHeader, Priority, Status, Tabs, inputClass, selectClass, cx } from "@/components/ui";
import { DataTable, type Row } from "@/components/data-table";
import { ActionForm, Submit } from "@/components/action-form";
import { createTaskAction, setTaskStatusAction } from "@/app/actions";
import { day, relative, requestTime } from "@/lib/format";

export const metadata = { title: "Tasks" };
const VIEWS = ["mine", "team", "overdue", "all", "done"] as const;

export default async function TasksPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const user = await requireUser();
  if (user.role === "student") redirect("/me");
  const sp = await searchParams;
  const view = (VIEWS as readonly string[]).includes(sp.view ?? "") ? (sp.view as (typeof VIEWS)[number]) : "mine";
  const [tasks, staff] = await Promise.all([listTasks(user, view), staffDirectory()]);
  const tabs = [
    { key: "mine", label: "Assigned to me", href: "/tasks" },
    { key: "team", label: "My team", href: "/tasks?view=team" },
    { key: "overdue", label: "Overdue", href: "/tasks?view=overdue" },
    ...(has(user, "tasks.view_all") ? [{ key: "all", label: "All teams", href: "/tasks?view=all" }] : []),
    { key: "done", label: "Completed", href: "/tasks?view=done" },
  ];
  const now = requestTime();

  const rows: Row[] = tasks.map((t) => {
    const overdue = !!t.due_at && new Date(t.due_at).getTime() < now && t.status !== "done";
    return {
      id: t.id,
      tone: overdue ? "bad" : undefined,
      text: { task: t.title, owner: t.assignee_name ?? t.team ?? "", due: t.due_at ? day(t.due_at) : "", priority: t.priority, status: t.status, source: t.source === "automation" ? "Automation" : "Manual" },
      sort: { due: t.due_at ? new Date(t.due_at).getTime() : Number.MAX_SAFE_INTEGER, priority: ["low", "normal", "high", "urgent"].indexOf(t.priority) },
      facets: { priority: t.priority, source: t.source === "automation" ? "automation" : "manual" },
      cells: {
        task: (
          <div className="min-w-0 max-w-lg">
            <p className="font-medium text-ink">{t.title}</p>
            {t.detail && <p className="mt-0.5 line-clamp-1 text-xs text-ink-3">{t.detail}</p>}
          </div>
        ),
        source: t.source === "automation" ? <span className="inline-flex items-center gap-1 text-xs text-ink-3" title="Created by Automation Studio"><Bot className="size-3.5" />Automation</span> : <span className="text-xs text-ink-3">Manual</span>,
        owner: <span className="text-ink-2">{t.assignee_name ?? t.team ?? "—"}</span>,
        due: <span className={cx("whitespace-nowrap", overdue ? "font-medium text-bad" : "text-ink-2")} title={t.due_at ? day(t.due_at) : undefined}>{relative(t.due_at)}</span>,
        priority: <Priority value={t.priority} />,
        status: <Status status={t.status} />,
        action: t.status !== "done" && (
          <ActionForm action={setTaskStatusAction} className="flex justify-end gap-1">
            <input type="hidden" name="id" value={t.id} />
            {t.status === "open" && <Submit size="sm" variant="ghost" name="status" value="in_progress">Start</Submit>}
            <Submit size="sm" variant="secondary" name="status" value="done">Complete</Submit>
          </ActionForm>
        ),
      },
    };
  });

  return (
    <>
      <PageHeader title="Tasks" meta={<span>One list for every department. Automations create tasks with owners and due dates.</span>} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <Tabs items={tabs} current={view} />
          <DataTable id="tasks" label="Tasks" rows={rows} exportName="tasks" selectable search="Search tasks"
            empty={<Empty title="Nothing here">You&apos;re all caught up.</Empty>}
            filters={[{ key: "priority", label: "Priority", options: ["urgent", "high", "normal", "low"].map((p) => ({ value: p, label: p[0].toUpperCase() + p.slice(1) })) }, { key: "source", label: "Source", options: [{ value: "automation", label: "Automation" }, { value: "manual", label: "Manual" }] }]}
            columns={[
              { key: "task", label: "Task", hideable: false },
              { key: "source", label: "Source", defaultHidden: true },
              { key: "owner", label: "Owner" },
              { key: "due", label: "Due" },
              { key: "priority", label: "Priority" },
              { key: "status", label: "Status" },
              { key: "action", label: "", sortable: false, hideable: false, className: "w-px" },
            ]} />
        </div>
        <aside id="new-task" className="scroll-mt-20 self-start rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)] p-5" aria-labelledby="h-new-task">
          <h2 id="h-new-task" className="mb-4 text-[16px] font-semibold text-ink">New task</h2>
          <ActionForm action={createTaskAction} resetOnSuccess className="space-y-3.5">
            <Field label="Title" htmlFor="title" required error="Give the task a title."><input id="title" name="title" required maxLength={200} className={inputClass} /></Field>
            <Field label="Assign to" htmlFor="assignee_id" required>
              <select id="assignee_id" name="assignee_id" className={selectClass} defaultValue={user.id}>
                {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name} · {s.title}</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Priority" htmlFor="priority" required>
                <select id="priority" name="priority" className={selectClass} defaultValue="normal">{["low", "normal", "high", "urgent"].map((p) => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>)}</select>
              </Field>
              <Field label="Due" htmlFor="due_at"><input id="due_at" name="due_at" type="date" className={inputClass} /></Field>
            </div>
            <Submit>Create task</Submit>
          </ActionForm>
        </aside>
      </div>
    </>
  );
}
