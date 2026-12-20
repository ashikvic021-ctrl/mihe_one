import { requestTime } from "@/lib/format";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { getPortal } from "@/lib/services/portal";
import { ActionForm, Submit } from "@/components/action-form";
import { addStudentTaskAction, studentTaskAction } from "@/app/actions";
import { Field, PageHeader, Tabs, cx, inputClass, panelClass } from "@/components/ui";
import { Chip, daysUntil, dueLabel } from "@/components/portal";
import { day } from "@/lib/format";

export const metadata = { title: "Tasks · My MIHE" };

export default async function Tasks({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const user = await requirePermission("self.portal");
  if (!user.student_id) redirect("/");
  const { view = "current" } = await searchParams;
  const p = await getPortal(user);
  const now = requestTime();
  const current = p.tasks.filter((t) => !t.completed_at);
  const done = p.tasks.filter((t) => t.completed_at);
  const list = view === "completed" ? done : current;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader eyebrow="My MIHE" title="Tasks" description="Tasks from MIHE and your units, plus your own. Mandatory tasks can block enrolment until they're done." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <Tabs className="mb-4" current={view} items={[
            { key: "current", label: "Current", href: "/me/tasks", count: current.length },
            { key: "completed", label: "Completed", href: "/me/tasks?view=completed", count: done.length },
          ]} />
          {list.length === 0 ? <p className="text-[14px] text-ink-3">{view === "completed" ? "Nothing completed yet." : "You're all caught up."}</p> : (
            <ul className="space-y-3">
              {list.map((t, i) => (
                <li key={t.id} className={cx(panelClass, "animate-rise flex flex-wrap items-start gap-4 p-4")} style={{ ["--i" as string]: i }}>
                  <div className="min-w-0 flex-1">
                    <p className={cx("text-[15.5px] font-medium", t.completed_at ? "text-ink-3 line-through" : "text-ink")}>{t.title}</p>
                    {t.detail && <p className="mt-1 text-[14px] text-ink-2">{t.detail}</p>}
                    <p className="mt-2 flex flex-wrap gap-1.5">
                      {t.mandatory && <Chip tone="mandatory">Mandatory</Chip>}
                      {t.blocks_enrolment && !t.completed_at && <Chip tone="overdue">Blocks enrolment</Chip>}
                      {t.due_at && !t.completed_at && <Chip tone={daysUntil(t.due_at, now) < 0 ? "overdue" : "neutral"}>{dueLabel(t.due_at, now)}</Chip>}
                      {t.completed_at && <Chip tone="good">Completed {day(t.completed_at)}</Chip>}
                      <Chip>{t.source}</Chip>
                    </p>
                  </div>
                  {!t.completed_at && (
                    <ActionForm action={studentTaskAction}>
                      <input type="hidden" name="task_id" value={t.id} />
                      <input type="hidden" name="op" value={t.action_kind ? "respond" : "done"} />
                      <Submit size="sm" variant={t.action_kind ? "primary" : "secondary"}>{t.action_label ?? "Mark done"}</Submit>
                    </ActionForm>
                  )}
                  {t.completed_at && !t.action_kind && (
                    <ActionForm action={studentTaskAction}>
                      <input type="hidden" name="task_id" value={t.id} /><input type="hidden" name="op" value="undo" />
                      <Submit size="sm" variant="ghost">Undo</Submit>
                    </ActionForm>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
        <aside>
          <section className={cx(panelClass, "p-5")} aria-labelledby="h-add">
            <h2 id="h-add" className="mb-3 text-[16px] font-semibold text-ink">Add a personal task</h2>
            <ActionForm action={addStudentTaskAction} resetOnSuccess className="space-y-3">
              <Field label="Task" htmlFor="task-title" required><input id="task-title" name="title" required maxLength={160} className={inputClass} /></Field>
              <Field label="Due date" htmlFor="task-due" hint="Optional"><input id="task-due" name="due" type="date" className={inputClass} /></Field>
              <Submit size="sm">Add task</Submit>
            </ActionForm>
          </section>
        </aside>
      </div>
    </div>
  );
}
