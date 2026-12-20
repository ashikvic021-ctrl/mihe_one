import { ActionForm, Submit } from "@/components/action-form";
import { createCaseAction } from "@/app/actions";
import { inputClass, labelClass } from "@/components/ui";

export function NewCaseForm({ categories, staff }: { categories: { id: string; name: string; sla_hours: number; sensitive: boolean }[]; staff: boolean }) {
  return (
    <ActionForm action={createCaseAction} resetOnSuccess className="space-y-3 p-5">
      {staff && <div><label className={labelClass} htmlFor="student_id">Student ID (optional)</label><input id="student_id" name="student_id" placeholder="MIHE-260041" className={inputClass} /></div>}
      <div><label className={labelClass} htmlFor="category_id">What do you need help with?</label>
        <select id="category_id" name="category_id" required className={inputClass}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}{c.sensitive ? " (confidential)" : ""} — reply within {c.sla_hours}h</option>)}
        </select></div>
      <div><label className={labelClass} htmlFor="subject">Subject</label><input id="subject" name="subject" required maxLength={160} className={inputClass} /></div>
      <div><label className={labelClass} htmlFor="description">Details</label><textarea id="description" name="description" required rows={4} className={`${inputClass} h-auto py-2`} /></div>
      {staff && <div><label className={labelClass} htmlFor="priority">Priority</label>
        <select id="priority" name="priority" defaultValue="normal" className={inputClass}>{["low", "normal", "high", "urgent"].map((p) => <option key={p}>{p}</option>)}</select></div>}
      <p className="text-xs text-ink-3">You don&apos;t need to know which department handles it. MIHE ONE routes it for you.</p>
      <Submit>Submit request</Submit>
    </ActionForm>
  );
}
