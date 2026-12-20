import { notFound } from "next/navigation";
import { requirePermission, has } from "@/lib/auth/session";
import { getStudent360 } from "@/lib/services/records";
import { Card, CardHeader, PageHeader, SyntheticNote, inputClass } from "@/components/ui";
import { Student360 } from "@/components/student-360";
import { ActionForm, Submit } from "@/components/action-form";
import { raiseAlertAction, requestRefundAction } from "@/app/actions";

export default async function StudentPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("students.view");
  const { id } = await params;
  const data = await getStudent360(user, decodeURIComponent(id));
  if (!data) notFound();
  const side = (
    <>
      {has(user, "academic.raise_alert") && (
        <Card>
          <CardHeader title="Raise an academic concern" description="Creates a supportive follow-up for the adviser. It never changes enrolment, CoE or grades." />
          <ActionForm action={raiseAlertAction} resetOnSuccess className="space-y-2 p-5">
            <input type="hidden" name="student_id" value={data.student.id} />
            <textarea name="concern" required rows={3} className={`${inputClass} h-auto py-2`} placeholder="What have you noticed?" aria-label="Concern" />
            <Submit size="sm">Raise concern</Submit>
          </ActionForm>
        </Card>
      )}
      {has(user, "finance.request_refund") && (
        <Card>
          <CardHeader title="Request a refund" description="Goes to a second finance approver (maker-checker)." />
          <ActionForm action={requestRefundAction} resetOnSuccess className="space-y-2 p-5">
            <input type="hidden" name="student_id" value={data.student.id} />
            <input name="amount" type="number" step="0.01" min="0.01" required placeholder="Amount (AUD)" className={inputClass} aria-label="Amount in AUD" />
            <input name="reason" required placeholder="Reason" className={inputClass} aria-label="Reason" />
            <Submit size="sm">Submit for approval</Submit>
          </ActionForm>
        </Card>
      )}
    </>
  );
  return (
    <>
      <PageHeader eyebrow="Student 360" title={data.student.full_name} actions={<SyntheticNote />} />
      <Student360 data={data} side={side} />
    </>
  );
}
