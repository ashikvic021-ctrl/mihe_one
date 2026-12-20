import Link from "next/link";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { getPortal } from "@/lib/services/portal";
import { Note, PageHeader, cx, panelClass } from "@/components/ui";
import { CountUp } from "@/components/motion";
import { Chip } from "@/components/portal";
import { aud, day } from "@/lib/format";

export const metadata = { title: "Fees · My MIHE" };

export default async function Fees() {
  const user = await requirePermission("self.portal");
  if (!user.student_id) redirect("/");
  const p = await getPortal(user);
  const today = new Date().toISOString().slice(0, 10);
  const open = p.invoices.filter((i) => i.paid_cents < i.amount_cents);
  const upcoming = open.filter((i) => i.due_on >= today).reduce((n, i) => n + i.amount_cents - i.paid_cents, 0);
  const paid = p.invoices.reduce((n, i) => n + i.paid_cents, 0);
  const tiles: [string, number, string?][] = [["Total outstanding", p.stats.balance], ["Overdue", p.stats.overdueCents, p.stats.overdueCents > 0 ? "text-bad" : undefined], ["Upcoming", upcoming], ["Paid to date", paid]];

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader eyebrow="My records" title="Fees and payments" />
      <section aria-label="Fee summary" className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map(([label, cents, tone], i) => (
          <div key={label} className={cx(panelClass, "animate-rise p-5")} style={{ ["--i" as string]: i }}>
            <p className="eyebrow text-ink-4">{label}</p>
            <p className={cx("mt-1 text-[26px] font-semibold tabular", tone ?? "text-ink")}><CountUp value={aud(cents)} /></p>
          </div>
        ))}
      </section>

      {p.holds.length > 0 && (
        <div className="mb-6"><Note tone="warn">Hold on your account: {p.holds[0].reason}. It blocks {p.holds[0].blocks.toLowerCase()}. {p.holds[0].how_to_clear}</Note></div>
      )}

      <section aria-labelledby="h-tx" className={cx(panelClass, "mb-6 p-5")}>
        <h2 id="h-tx" className="mb-3 text-[18px] font-semibold text-ink">Transactions</h2>
        <ul className="divide-y divide-line">
          {p.invoices.map((i) => {
            const bal = i.amount_cents - i.paid_cents;
            const late = bal > 0 && i.due_on < today;
            return (
              <li key={i.id} className="flex flex-wrap items-center gap-3 py-3 text-[14.5px]">
                <span className="min-w-0 flex-1">
                  <span className="block text-ink">{i.description}</span>
                  <span className="text-[12.5px] text-ink-3">{i.id} · due {day(i.due_on)}</span>
                </span>
                <span className="text-right tabular">
                  <span className="block font-medium text-ink">{aud(i.amount_cents)}</span>
                  {bal === 0 ? <Chip tone="good">Paid</Chip> : late ? <Chip tone="mandatory">{aud(bal)} overdue</Chip> : <Chip tone="info">{aud(bal)} to pay</Chip>}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="h-pay" className={cx(panelClass, "p-5")}>
        <h2 id="h-pay" className="text-[16px] font-semibold text-ink">Paying your fees</h2>
        <p className="mt-1 text-[14px] text-ink-2">
          Online payment opens when MIHE connects its payment provider. Until then this demo does not take or record payments.
          Need more time? <Link href="/me/help#ask" className="font-medium text-teal hover:text-teal-strong">Ask for a payment plan</Link> and choose Fees and payments.
        </p>
      </section>
    </div>
  );
}
