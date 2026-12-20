import { notFound } from "next/navigation";
import { requirePermission, has } from "@/lib/auth/session";
import { getStudent360 } from "@/lib/services/records";
import { Eyebrow, Field, inputClass, textareaClass } from "@/components/ui";
import { STUDENT_TABS, Student360, type StudentTab } from "@/components/student-360";
import { ActionForm, Submit } from "@/components/action-form";
import { raiseAlertAction, requestRefundAction } from "@/app/actions";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: decodeURIComponent((await params).id) };
}

export default async function StudentPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const user = await requirePermission("students.view");
  const { id } = await params;
  const t = (await searchParams).tab;
  const tab: StudentTab = (STUDENT_TABS as readonly string[]).includes(t ?? "") ? (t as StudentTab) : "overview";
  const data = await getStudent360(user, decodeURIComponent(id));
  if (!data) notFound();

  const side = (has(user, "academic.raise_alert") || has(user, "finance.request_refund")) && (
    <div className="space-y-6 border-t border-line pt-5">
      <Eyebrow>Actions</Eyebrow>
      {has(user, "academic.raise_alert") && (
        <ActionForm action={raiseAlertAction} resetOnSuccess className="space-y-2">
          <input type="hidden" name="student_id" value={data.student.id} />
          <Field label="Raise an academic concern" htmlFor="concern" required hint="Creates a supportive follow-up for the adviser. Never changes enrolment, CoE or grades." error="Describe what you have noticed.">
            <textarea id="concern" name="concern" required rows={3} className={textareaClass} placeholder="What have you noticed?" />
          </Field>
          <Submit size="sm" variant="secondary">Raise concern</Submit>
        </ActionForm>
      )}
      {has(user, "finance.request_refund") && (
        <ActionForm action={requestRefundAction} resetOnSuccess className="space-y-3">
          <p className="text-[14px] font-medium text-ink">Request a refund</p>
          <Field label="Amount in AUD" htmlFor="amount" required error="Enter an amount above zero.">
            <input id="amount" name="amount" type="number" inputMode="decimal" step="0.01" min="0.01" required placeholder="0.00" className={`${inputClass} tabular`} />
          </Field>
          <Field label="Reason" htmlFor="reason" required error="A reason is required.">
            <input id="reason" name="reason" required className={inputClass} />
          </Field>
          <input type="hidden" name="student_id" value={data.student.id} />
          <Submit size="sm" variant="secondary">Submit for approval</Submit>
          <p className="text-xs text-ink-3">A second finance approver decides it (maker-checker).</p>
        </ActionForm>
      )}
    </div>
  );

  return <Student360 data={data} side={side} tab={tab} />;
}
