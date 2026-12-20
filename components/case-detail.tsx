import Link from "next/link";
import { Lock } from "lucide-react";
import { Eyebrow, Priority, RecordHeader, Status, cx, checkboxClass } from "@/components/ui";
import { ActionForm, Submit } from "@/components/action-form";
import { addCaseNoteAction, setCaseStatusAction } from "@/app/actions";
import { when, relative } from "@/lib/format";
import type { getCase } from "@/lib/services/connect";

export function CaseDetail({ data, canManage, student }: { data: NonNullable<Awaited<ReturnType<typeof getCase>>>; canManage: boolean; student: boolean }) {
  const c = data.case;
  const open = !["resolved", "closed"].includes(c.status);
  const breached = open && new Date(c.due_at) < new Date();
  return (
    <>
      <RecordHeader title={c.subject} identifier={c.number} kicker={student ? "Your request" : c.category} status={<Status status={c.status} />}
        actions={canManage && open && (
          <ActionForm action={setCaseStatusAction} className="flex flex-wrap gap-2">
            <input type="hidden" name="id" value={c.id} />
            {c.status !== "in_progress" && <Submit variant="secondary" name="status" value="in_progress">Take &amp; start</Submit>}
            {c.status !== "awaiting_student" && <Submit variant="secondary" name="status" value="awaiting_student">Awaiting student</Submit>}
            <Submit variant="primary" name="status" value="resolved">Resolve</Submit>
          </ActionForm>
        )}
        meta={[
          { label: "Team", value: c.assigned_team },
          ...(!student ? [{ label: "Priority", value: <Priority value={c.priority} /> }] : []),
          { label: "Opened", value: when(c.created_at) },
          open ? { label: "Reply due", value: <span className={cx(breached && "font-medium text-bad")}>{when(c.due_at)} · {relative(c.due_at)}</span> } : { label: "Resolved", value: when(c.resolved_at) },
        ]} />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)] p-6">
          <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-ink">{c.description}</p>

          <h2 className="mb-1 mt-10 text-[16px] font-semibold text-ink">Conversation</h2>
          <p className="mb-4 text-xs text-ink-3">{student ? "Messages between you and MIHE staff." : "Internal notes are never shown to the student."}</p>
          {data.notes.length === 0 ? <p className="py-2 text-[14px] text-ink-3">No messages yet.</p> : (
            <ol className="space-y-3">
              {data.notes.map((n) => (
                <li key={n.id} className={cx("rounded-lg border px-4 py-3", n.internal ? "border-dashed border-warn/40 bg-warn-bg/40" : "border-line bg-surface")}>
                  <p className="flex flex-wrap items-center gap-x-2 text-xs text-ink-3">
                    <span className="font-medium text-ink-2">{n.author ?? "MIHE"}</span>{when(n.created_at)}
                    {n.internal && <span className="inline-flex items-center gap-1 text-warn-ink"><Lock className="size-3" />Internal</span>}
                  </p>
                  <p className="mt-1.5 whitespace-pre-wrap text-[14.5px] text-ink">{n.body}</p>
                </li>
              ))}
            </ol>
          )}
          {(student || canManage) && (
            <ActionForm action={addCaseNoteAction} resetOnSuccess className="mt-4 rounded-lg border border-line bg-surface p-3 focus-within:border-teal/60">
              <input type="hidden" name="id" value={c.id} />
              <label htmlFor="note-body" className="sr-only">Message</label>
              <textarea id="note-body" name="body" required rows={3} className="field-input min-h-16 w-full resize-y bg-transparent px-1 py-1 text-[14px] leading-relaxed text-ink placeholder:text-ink-4 focus:outline-none" placeholder={student ? "Reply to MIHE…" : "Add a note…"} />
              <div className="mt-2 flex items-center justify-end gap-3">
                {!student && <label className="mr-auto flex items-center gap-1.5 text-xs text-ink-2"><input type="checkbox" name="internal" defaultChecked className={checkboxClass} /> Internal only</label>}
                <Submit size="sm">{student ? "Send reply" : "Add note"}</Submit>
              </div>
            </ActionForm>
          )}
        </div>

        <aside className="space-y-6 self-start rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)] p-5" aria-label="Case context">
          <div>
            <Eyebrow className="mb-2">Details</Eyebrow>
            <dl className="space-y-2 text-[14px]">
              <div className="flex justify-between gap-3"><dt className="text-ink-3">Category</dt><dd className="flex items-center gap-1 text-right text-ink">{c.sensitive && <Lock className="size-3 text-warn-ink" aria-label="Confidential" />}{c.category}</dd></div>
              {!student && <div className="flex justify-between gap-3"><dt className="text-ink-3">Student</dt><dd className="text-right">{c.student_id ? <Link className="font-medium text-teal-strong hover:underline" href={`/students/${c.student_id}`}>{c.student_name}</Link> : "—"}</dd></div>}
              {!student && <div className="flex justify-between gap-3"><dt className="text-ink-3">Assignee</dt><dd className="text-right text-ink">{c.assignee_name ?? "Unassigned"}</dd></div>}
            </dl>
          </div>
          {data.tasks.length > 0 && (
            <div className="border-t border-line pt-5">
              <Eyebrow className="mb-2">Linked tasks</Eyebrow>
              <ul className="space-y-2.5">{data.tasks.map((t) => <li key={t.id} className="text-[14px]"><p className="text-ink">{t.title}</p><p className="mt-0.5 flex items-center gap-2 text-xs text-ink-3"><Status status={t.status} className="text-xs" />{t.team}</p></li>)}</ul>
              <p className="mt-3 text-xs text-ink-3">Created by Automation Studio.</p>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
