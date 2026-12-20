import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { financeOverview } from "@/lib/services/records";
import { Metric, Note, PageHeader } from "@/components/ui";
import { DataTable, type Row } from "@/components/data-table";
import { aud, day, requestTime } from "@/lib/format";

export const metadata = { title: "Student finance" };

export default async function FinancePage() {
  await requirePermission("students.finance");
  const f = await financeOverview();
  const billed = Number(f.totals.billed), paid = Number(f.totals.paid), overdue = Number(f.totals.overdue);
  const now = requestTime();
  return (
    <>
      <PageHeader title="Student finance" meta={<span>Trimester 3, 2026 fee accounts</span>} />
      <section aria-label="Summary" className="mb-6 grid grid-cols-2 gap-6 rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)] p-5 sm:grid-cols-4">
        <Metric size="lg" label="Billed" value={aud(billed)} />
        <Metric size="lg" label="Collected" value={aud(paid)} sub={`${((paid / Math.max(billed, 1)) * 100).toFixed(1)}% of billed`} />
        <Metric size="lg" label="Outstanding" value={aud(billed - paid)} />
        <Metric size="lg" label="Overdue" value={aud(overdue)} sub={`${f.totals.overdue_n} invoices past due`} tone={f.totals.overdue_n ? "warn" : undefined} />
      </section>
      <h2 className="mb-3 text-[18px] font-semibold text-ink">Overdue invoices</h2>
      <DataTable id="overdue-invoices" label="Overdue invoices" exportName="overdue-invoices" selectable
        columns={[
          { key: "student", label: "Student", hideable: false },
          { key: "invoice", label: "Invoice" },
          { key: "due", label: "Due" },
          { key: "days", label: "Days overdue", align: "right" },
          { key: "balance", label: "Balance", align: "right" },
        ]}
        rows={f.overdue.map((i): Row => {
          const days = Math.floor((now - new Date(i.due_on).getTime()) / 86_400_000);
          return {
            id: i.id,
            tone: days > 30 ? "bad" : undefined,
            text: { student: i.full_name, invoice: i.id, due: day(i.due_on), days: String(days), balance: (Number(i.balance) / 100).toFixed(2) },
            sort: { due: new Date(i.due_on).getTime(), days, balance: Number(i.balance) },
            cells: {
              student: <Link href={`/students/${i.student_id}?tab=finance`} className="font-medium text-ink hover:text-teal-strong">{i.full_name}</Link>,
              invoice: <span className="font-mono text-xs text-ink-3">{i.id}</span>,
              due: <span className="text-ink-2">{day(i.due_on)}</span>,
              days: <span className={days > 30 ? "font-medium text-bad" : "text-ink-2"}>{days}</span>,
              balance: <span className="font-medium text-ink">{aud(Number(i.balance))}</span>,
            },
          };
        })} />
      <div className="mt-4"><Note>The accounting system remains the ledger of record. Open a student to request a refund; refunds always need a second finance approver.</Note></div>
    </>
  );
}
