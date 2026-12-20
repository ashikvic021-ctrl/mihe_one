import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getStudent360, campusAssets } from "@/lib/services/records";
import { categories } from "@/lib/services/connect";
import { Field, LinkButton, Status, Timeline, selectClass, textareaClass, cx } from "@/components/ui";
import { Meter } from "@/components/charts";
import { NewCaseForm } from "@/components/new-case-form";
import { ActionForm, Submit } from "@/components/action-form";
import { reportFaultAction } from "@/app/actions";
import { aud, day } from "@/lib/format";

export const metadata = { title: "My MIHE" };

/** Student self-service. Designed for phones first: one column, the most-used things on top. */
export default async function MyMihe() {
  const user = await requireUser();
  if (user.role !== "student" || !user.student_id) redirect("/");
  const [data, cats, assets] = await Promise.all([getStudent360(user, user.student_id), categories(), campusAssets()]);
  if (!data) redirect("/login");
  const s = data.student;
  const balance = data.invoices?.reduce((n, i) => n + Number(i.amount_cents) - Number(i.paid_cents), 0) ?? 0;
  const nextDue = data.invoices?.find((i) => Number(i.paid_cents) < Number(i.amount_cents));
  const open = data.cases.filter((c) => !["resolved", "closed"].includes(c.status));

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-ink md:text-[28px]">Hi {user.full_name.split(" ")[0]}</h1>
          <p className="mt-1 text-[13px] text-ink-3">{s.programme} · {s.campus}</p>
        </div>
        <LinkButton href="#ask" variant="primary">Ask for help</LinkButton>
      </header>

      <section aria-label="Summary" className="mb-8 grid gap-px overflow-hidden rounded-[10px] border border-line bg-line shadow-[0_1px_2px_rgb(16_39_64/0.04)] sm:grid-cols-3">
        <div className="bg-surface p-4">
          <p className="text-[12.5px] text-ink-3">Course progress</p>
          <p className="mt-1 text-[22px] font-semibold tracking-tight text-ink tabular">{s.units_completed}<span className="text-[15px] font-normal text-ink-3"> / {s.total_units} units</span></p>
          <div className="mt-2.5"><Meter value={s.units_completed} max={s.total_units} label="Course progress" /></div>
        </div>
        <Link href="#fees" className="bg-surface p-4 hover:bg-surface-2/60">
          <p className="text-[12.5px] text-ink-3">Fees outstanding</p>
          <p className={cx("mt-1 text-[22px] font-semibold tracking-tight tabular", balance > 0 ? "text-ink" : "text-ink")}>{aud(balance)}</p>
          <p className="mt-1 text-xs text-ink-3">{nextDue ? `Next due ${day(nextDue.due_on)}` : "All paid"}</p>
        </Link>
        <Link href="#requests" className="bg-surface p-4 hover:bg-surface-2/60">
          <p className="text-[12.5px] text-ink-3">Open requests</p>
          <p className="mt-1 text-[22px] font-semibold tracking-tight text-ink tabular">{open.length}</p>
          <p className="mt-1 text-xs text-ink-3">{data.cases.length} in total</p>
        </Link>
      </section>

      <div className="grid gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-8">
          <section id="requests" aria-labelledby="h-requests" className="scroll-mt-20">
            <h2 id="h-requests" className="mb-3 text-[17px] font-semibold text-ink">My requests</h2>
            {data.cases.length === 0 ? <p className="text-[13px] text-ink-3">You have no requests yet.</p> : (
              <ul className="divide-y divide-line rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)] px-5">
                {data.cases.map((c) => (
                  <li key={c.id}>
                    <Link href={`/connect/${c.id}`} className="flex items-center gap-3 py-3 hover:bg-surface-2/50">
                      <span className="min-w-0 flex-1"><span className="block truncate text-[14px] text-ink">{c.subject}</span><span className="text-xs text-ink-3">{c.number} · {day(c.created_at)}</span></span>
                      <Status status={c.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section id="fees" aria-labelledby="h-fees" className="scroll-mt-20">
            <h2 id="h-fees" className="mb-3 text-[17px] font-semibold text-ink">My fees</h2>
            <ul className="divide-y divide-line rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)] px-5">
              {data.invoices?.map((i) => {
                const paid = Number(i.paid_cents) >= Number(i.amount_cents);
                return (
                  <li key={i.id} className="flex items-center gap-3 py-3 text-[13px]">
                    <span className="min-w-0 flex-1"><span className="block text-ink">{i.description}</span><span className="text-xs text-ink-3">Due {day(i.due_on)}</span></span>
                    <span className="text-right tabular"><span className="block text-ink">{aud(Number(i.amount_cents))}</span><span className={cx("text-xs", paid ? "text-ink-2" : "text-ink-3")}>{paid ? "Paid" : `${aud(Number(i.amount_cents) - Number(i.paid_cents))} to pay`}</span></span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 text-xs text-ink-3">Questions about fees? Ask below and choose Fees and payments.</p>
          </section>

          <section aria-labelledby="h-journey" className="rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)] p-5">
            <h2 id="h-journey" className="mb-3 text-[17px] font-semibold text-ink">My journey</h2>
            <Timeline items={data.timeline.slice(0, 8).map((t) => ({ id: t.id, title: t.title, meta: day(t.occurred_at) }))} />
          </section>
        </div>

        <aside className="space-y-4">
          <section id="ask" aria-labelledby="h-ask" className="scroll-mt-20 rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)] p-5">
            <h2 id="h-ask" className="text-[17px] font-semibold text-ink">Ask MIHE</h2>
            <p className="mb-4 mt-0.5 text-[13px] text-ink-3">One place for every request.</p>
            <NewCaseForm categories={cats} staff={false} />
          </section>
          <section id="report-fault" aria-labelledby="h-fault" className="scroll-mt-20 rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)] p-5">
            <h2 id="h-fault" className="text-[15px] font-semibold text-ink">Report a campus problem</h2>
            <p className="mb-3 mt-0.5 text-[13px] text-ink-3">Same as scanning the QR code in the room.</p>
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
