import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { financeOverview } from "@/lib/services/records";
import { Card, CardHeader, PageHeader, SyntheticNote, Table } from "@/components/ui";
import { aud, day } from "@/lib/format";

export const metadata = { title: "Student finance" };

export default async function FinancePage() {
  await requirePermission("students.finance");
  const f = await financeOverview();
  const billed = Number(f.totals.billed), paid = Number(f.totals.paid);
  return (
    <>
      <PageHeader eyebrow="MIHE Corporate" title="Student finance" description="Fee accounts for Trimester 3, 2026. The accounting system remains the ledger of record; refunds always need a second finance approver." actions={<SyntheticNote />} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        {[["Billed", aud(billed)], ["Collected", `${aud(paid)} (${((paid / billed) * 100).toFixed(1)}%)`], ["Overdue", `${aud(Number(f.totals.overdue))} · ${f.totals.overdue_n} invoices`]].map(([l, v]) => (
          <Card key={l} className="p-4"><p className="text-xs text-ink-3">{l}</p><p className="mt-1 text-xl font-semibold text-ink tabular">{v}</p></Card>
        ))}
      </div>
      <Card>
        <CardHeader title="Overdue invoices" description="Open a student to request a refund or see their account" />
        <Table>
          <thead><tr><th>Invoice</th><th>Student</th><th>Due</th><th className="text-right">Balance</th></tr></thead>
          <tbody>{f.overdue.map((i) => (
            <tr key={i.id}><td className="font-mono text-xs">{i.id}</td><td><Link href={`/students/${i.student_id}`} className="text-ink hover:text-teal">{i.full_name}</Link></td><td className="text-xs text-bad">{day(i.due_on)}</td><td className="text-right tabular">{aud(Number(i.balance))}</td></tr>
          ))}</tbody>
        </Table>
      </Card>
    </>
  );
}
