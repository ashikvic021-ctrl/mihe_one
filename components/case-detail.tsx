import Link from "next/link";
import { Badge, Card, CardHeader, StatusBadge, inputClass } from "@/components/ui";
import { ActionForm, Submit } from "@/components/action-form";
import { addCaseNoteAction, setCaseStatusAction } from "@/app/actions";
import { when, relative } from "@/lib/format";
import type { getCase } from "@/lib/services/connect";

export function CaseDetail({ data, canManage, student }: { data: NonNullable<Awaited<ReturnType<typeof getCase>>>; canManage: boolean; student: boolean }) {
  const c = data.case;
  const open = !["resolved", "closed"].includes(c.status);
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6">
        <Card className="p-5">
          <div className="flex flex-wrap items-center gap-2"><StatusBadge status={c.status} /><StatusBadge status={c.priority} />{c.sensitive && <Badge tone="warn">Confidential category</Badge>}</div>
          <h2 className="mt-3 text-lg font-semibold text-ink">{c.subject}</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm text-ink-2">{c.description}</p>
        </Card>
        <Card>
          <CardHeader title="Conversation" description={student ? "Messages between you and MIHE staff" : "Internal notes are never shown to the student"} />
          <ul className="divide-y divide-line">
            {data.notes.length === 0 && <li className="px-5 py-6 text-sm text-ink-3">No messages yet.</li>}
            {data.notes.map((n) => (
              <li key={n.id} className="px-5 py-3">
                <p className="text-xs text-ink-3">{n.author ?? "MIHE"} · {when(n.created_at)} {n.internal && <Badge tone="warn" className="ml-1">Internal</Badge>}</p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-ink">{n.body}</p>
              </li>
            ))}
          </ul>
          {(student || canManage) && (
            <ActionForm action={addCaseNoteAction} resetOnSuccess className="border-t border-line p-5">
              <input type="hidden" name="id" value={c.id} />
              <textarea name="body" required rows={3} className={`${inputClass} h-auto py-2`} placeholder={student ? "Reply to MIHE…" : "Add a note…"} aria-label="Message" />
              <div className="mt-2 flex items-center gap-3">
                <Submit size="sm">{student ? "Send reply" : "Add note"}</Submit>
                {!student && <label className="flex items-center gap-1.5 text-xs text-ink-2"><input type="checkbox" name="internal" defaultChecked /> Internal only</label>}
              </div>
            </ActionForm>
          )}
        </Card>
      </div>
      <div className="space-y-6">
        <Card className="p-5 text-sm">
          <dl className="grid grid-cols-[100px_1fr] gap-y-2">
            <dt className="text-ink-3">Category</dt><dd className="text-ink">{c.category}</dd>
            <dt className="text-ink-3">Team</dt><dd className="text-ink">{c.assigned_team}</dd>
            {!student && <><dt className="text-ink-3">Student</dt><dd>{c.student_id ? <Link className="text-teal" href={`/students/${c.student_id}`}>{c.student_name}</Link> : "—"}</dd></>}
            <dt className="text-ink-3">Opened</dt><dd className="text-ink">{when(c.created_at)}</dd>
            <dt className="text-ink-3">{open ? "Due" : "Resolved"}</dt><dd className="text-ink">{open ? `${when(c.due_at)} (${relative(c.due_at)})` : when(c.resolved_at)}</dd>
          </dl>
          {canManage && open && (
            <ActionForm action={setCaseStatusAction} className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
              <input type="hidden" name="id" value={c.id} />
              {c.status !== "in_progress" && <Submit size="sm" variant="secondary" name="status" value="in_progress">Take &amp; start</Submit>}
              {c.status !== "awaiting_student" && <Submit size="sm" variant="secondary" name="status" value="awaiting_student">Awaiting student</Submit>}
              <Submit size="sm" variant="accent" name="status" value="resolved">Resolve</Submit>
            </ActionForm>
          )}
        </Card>
        {data.tasks.length > 0 && (
          <Card>
            <CardHeader title="Linked tasks" description="Created by MIHE Automate" />
            <ul className="divide-y divide-line">{data.tasks.map((t) => <li key={t.id} className="flex items-center justify-between gap-2 px-5 py-2.5 text-sm"><span className="text-ink">{t.title}</span><StatusBadge status={t.status} /></li>)}</ul>
          </Card>
        )}
      </div>
    </div>
  );
}
