import Link from "next/link";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { getStudent360, campusAssets } from "@/lib/services/records";
import { categories } from "@/lib/services/connect";
import { Field, PageHeader, Status, Timeline, selectClass, textareaClass } from "@/components/ui";
import { NewCaseForm } from "@/components/new-case-form";
import { ActionForm, Submit } from "@/components/action-form";
import { reportFaultAction } from "@/app/actions";
import { day } from "@/lib/format";

export const metadata = { title: "Help and requests · My MIHE" };

/** Ask MIHE (service requests), the student's request history, campus fault reports and their journey. */
export default async function HelpPage() {
  const user = await requirePermission("self.portal");
  if (!user.student_id) redirect("/");
  const [data, cats, assets] = await Promise.all([getStudent360(user, user.student_id), categories(), campusAssets()]);
  if (!data) redirect("/login");

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader eyebrow="My MIHE" title="Help and requests" description="One place for every question or request. We reply within the time shown for each topic." />
      <div className="grid gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-8">
          <section id="requests" aria-labelledby="h-requests" className="scroll-mt-20">
            <h2 id="h-requests" className="mb-3 text-[18px] font-semibold text-ink">My requests</h2>
            {data.cases.length === 0 ? <p className="text-[14px] text-ink-3">You have no requests yet.</p> : (
              <ul className="divide-y divide-line rounded-2xl border border-line bg-surface px-5 shadow-quiet">
                {data.cases.map((c) => (
                  <li key={c.id}>
                    <Link href={`/connect/${c.id}`} className="flex items-center gap-3 py-3 hover:bg-surface-2/50">
                      <span className="min-w-0 flex-1"><span className="block truncate text-[15px] text-ink">{c.subject}</span><span className="text-xs text-ink-3">{c.number} · {day(c.created_at)}</span></span>
                      <Status status={c.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section aria-labelledby="h-journey" className="rounded-2xl border border-line bg-surface p-5 shadow-quiet">
            <h2 id="h-journey" className="mb-3 text-[18px] font-semibold text-ink">My journey</h2>
            <Timeline items={data.timeline.slice(0, 10).map((t) => ({ id: t.id, title: t.title, meta: day(t.occurred_at) }))} />
          </section>
        </div>
        <aside className="space-y-4">
          <section id="ask" aria-labelledby="h-ask" className="scroll-mt-20 rounded-2xl border border-line bg-surface p-5 shadow-quiet">
            <h2 id="h-ask" className="text-[18px] font-semibold text-ink">Ask MIHE</h2>
            <p className="mb-4 mt-0.5 text-[14px] text-ink-3">Fees, enrolment, IT, documents, wellbeing and more.</p>
            <NewCaseForm categories={cats} staff={false} />
          </section>
          <section id="report-fault" aria-labelledby="h-fault" className="scroll-mt-20 rounded-2xl border border-line bg-surface p-5 shadow-quiet">
            <h2 id="h-fault" className="text-[16px] font-semibold text-ink">Report a campus problem</h2>
            <p className="mb-3 mt-0.5 text-[14px] text-ink-3">Same as scanning the QR code in the room.</p>
            <ActionForm action={reportFaultAction} resetOnSuccess className="space-y-3">
              <Field label="Equipment" htmlFor="asset_id" required>
                <select id="asset_id" name="asset_id" className={selectClass}>{assets.map((a) => <option key={a.id} value={a.id}>{a.name} · {a.room}, {a.campus}</option>)}</select>
              </Field>
              <Field label="What's wrong?" htmlFor="fault-description" required error="Describe the problem.">
                <textarea id="fault-description" name="description" required rows={2} className={textareaClass} />
              </Field>
              <Submit size="sm" variant="secondary">Report problem</Submit>
            </ActionForm>
          </section>
        </aside>
      </div>
    </div>
  );
}
