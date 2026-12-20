import { requireUser, has } from "@/lib/auth/session";
import { listTasks, staffDirectory } from "@/lib/services/work";
import { redirect } from "next/navigation";
import { Badge, Card, CardHeader, Empty, PageHeader, StatusBadge, Table, Tabs, inputClass, labelClass, cx } from "@/components/ui";
import { ActionForm, Submit } from "@/components/action-form";
import { createTaskAction, setTaskStatusAction } from "@/app/actions";
import { relative } from "@/lib/format";

export const metadata = { title: "My tasks" };
const VIEWS = ["mine", "team", "overdue", "all", "done"] as const;

export default async function TasksPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const user = await requireUser();
  if (user.role === "student") redirect("/me");
  const sp = await searchParams;
  const view = (VIEWS as readonly string[]).includes(sp.view ?? "") ? (sp.view as (typeof VIEWS)[number]) : "mine";
  const [tasks, staff] = await Promise.all([listTasks(user, view), staffDirectory()]);
  const tabs = [
    { key: "mine", label: "Mine", href: "/tasks" },
    { key: "team", label: "My team", href: "/tasks?view=team" },
    { key: "overdue", label: "Overdue", href: "/tasks?view=overdue" },
    ...(has(user, "tasks.view_all") ? [{ key: "all", label: "All teams", href: "/tasks?view=all" }] : []),
    { key: "done", label: "Completed", href: "/tasks?view=done" },
  ];
  return (
    <>
      <PageHeader eyebrow="Workspace" title="Tasks" description="One task list for every department. Automations create tasks with owners and due dates; you complete them here." />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <Tabs items={tabs} current={view} />
          <Card>
            {tasks.length === 0 ? <Empty title="Nothing here">You&apos;re all caught up.</Empty> : (
              <Table>
                <thead><tr><th>Task</th><th>Owner</th><th>Due</th><th>Priority</th><th>Status</th><th className="text-right">Action</th></tr></thead>
                <tbody>
                  {tasks.map((t) => {
                    const overdue = t.due_at && new Date(t.due_at) < new Date() && t.status !== "done";
                    return (
                      <tr key={t.id}>
                        <td className="max-w-md">
                          <p className="font-medium text-ink">{t.title}</p>
                          {t.detail && <p className="mt-0.5 line-clamp-2 text-xs text-ink-3">{t.detail}</p>}
                          {t.source === "automation" && <Badge tone="info" className="mt-1">MIHE Automate</Badge>}
                        </td>
                        <td className="text-xs text-ink-2">{t.assignee_name ?? t.team ?? "—"}</td>
                        <td className={cx("whitespace-nowrap text-xs", overdue ? "font-medium text-bad" : "text-ink-2")}>{relative(t.due_at)}</td>
                        <td><StatusBadge status={t.priority} /></td>
                        <td><StatusBadge status={t.status} /></td>
                        <td className="text-right">
                          {t.status !== "done" && (
                            <ActionForm action={setTaskStatusAction} className="inline-flex gap-1">
                              <input type="hidden" name="id" value={t.id} />
                              {t.status === "open" && <Submit size="sm" variant="secondary" name="status" value="in_progress">Start</Submit>}
                              <Submit size="sm" variant="accent" name="status" value="done">Complete</Submit>
                            </ActionForm>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            )}
          </Card>
        </div>
        <Card className="h-fit">
          <CardHeader title="New task" />
          <ActionForm action={createTaskAction} resetOnSuccess className="space-y-3 p-5">
            <div><label className={labelClass} htmlFor="title">Title</label><input id="title" name="title" required className={inputClass} /></div>
            <div><label className={labelClass} htmlFor="assignee_id">Assign to</label>
              <select id="assignee_id" name="assignee_id" className={inputClass} defaultValue={user.id}>
                {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name} — {s.title}</option>)}
              </select></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className={labelClass} htmlFor="priority">Priority</label>
                <select id="priority" name="priority" className={inputClass} defaultValue="normal">{["low", "normal", "high", "urgent"].map((p) => <option key={p}>{p}</option>)}</select></div>
              <div><label className={labelClass} htmlFor="due_at">Due</label><input id="due_at" name="due_at" type="date" className={inputClass} /></div>
            </div>
            <Submit>Create task</Submit>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
