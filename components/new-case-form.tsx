import { ActionForm, Submit } from "@/components/action-form";
import { createCaseAction } from "@/app/actions";
import { Field, inputClass, selectClass, textareaClass } from "@/components/ui";

export function NewCaseForm({ categories, staff }: { categories: { id: string; name: string; sla_hours: number; sensitive: boolean }[]; staff: boolean }) {
  return (
    <ActionForm action={createCaseAction} resetOnSuccess className="space-y-3.5">
      {staff && (
        <Field label="Student ID" htmlFor="student_id" hint="Leave blank for a general enquiry.">
          <input id="student_id" name="student_id" placeholder="MIHE-260041" className={`${inputClass} font-mono`} pattern="MIHE-\d{6}" />
        </Field>
      )}
      <Field label="What do you need help with?" htmlFor="category_id" required>
        <select id="category_id" name="category_id" required className={selectClass}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}{c.sensitive ? " (confidential)" : ""} · reply within {c.sla_hours}h</option>)}
        </select>
      </Field>
      <Field label="Subject" htmlFor="subject" required error="Add a short subject.">
        <input id="subject" name="subject" required maxLength={160} className={inputClass} />
      </Field>
      <Field label="Details" htmlFor="description" required error="Tell us a little more.">
        <textarea id="description" name="description" required rows={4} className={textareaClass} />
      </Field>
      {staff && (
        <Field label="Priority" htmlFor="priority" required>
          <select id="priority" name="priority" defaultValue="normal" className={selectClass}>{["low", "normal", "high", "urgent"].map((p) => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>)}</select>
        </Field>
      )}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Submit>Submit request</Submit>
        {!staff && <p className="text-xs text-ink-3">We route it to the right team for you.</p>}
      </div>
    </ActionForm>
  );
}
