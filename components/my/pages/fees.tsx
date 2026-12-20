"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { CreditCard, Receipt as ReceiptIcon, Wallet } from "lucide-react";
import { usePortal } from "@/components/my/portal-context";
import { EmptyState, PageHeader, StatusChip, statusTone } from "@/components/my/kit";
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, Input } from "@/components/my/ui";
import { cn } from "@/lib/my/utils";
import { feeTotals, owing } from "@/lib/my/derive";
import { fmtDate, fmtMoney } from "@/lib/my/format";
import type { Fee, Tone } from "@/lib/my/types";

function PayDialog({ fees, onPay }: { fees: Fee[]; onPay: (ids: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const outstanding = fees.filter((f) => f.status !== "paid");
  const total = outstanding.filter((f) => selected.includes(f.id)).reduce((n, f) => n + owing(f), 0);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button disabled={!outstanding.length}><CreditCard aria-hidden="true" /> Pay now</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Demo checkout</DialogTitle>
          <DialogDescription>This is a demonstration checkout. No card is charged and no money moves — it records a demo receipt so you can see the flow.</DialogDescription>
        </DialogHeader>
        <ul className="space-y-2">
          {outstanding.map((f) => (
            <li key={f.id}>
              <label className="flex items-center gap-3 rounded-xl border border-border p-3 text-[13.5px]">
                <input type="checkbox" checked={selected.includes(f.id)} onChange={(e) => setSelected((prev) => (e.target.checked ? [...prev, f.id] : prev.filter((id) => id !== f.id)))} className="h-4 w-4 accent-[var(--p-brand)]" />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-foreground">{f.description}</span>
                  <span className="block text-[12px] text-muted-foreground">Due {fmtDate(f.due)}</span>
                </span>
                <span className="tnum font-semibold text-foreground">{fmtMoney(owing(f))}</span>
              </label>
            </li>
          ))}
        </ul>
        <DialogFooter className="items-center gap-3 sm:justify-between">
          <span className="tnum text-[15px] font-semibold text-foreground">Total {fmtMoney(total)}</span>
          <Button disabled={!total} onClick={() => { onPay(selected); setSelected([]); setOpen(false); }}>Pay {fmtMoney(total)}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function FeesPage() {
  const { data, actions } = usePortal();
  const fees = data.fees;
  const totals = feeTotals(fees);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const receipts = useMemo(() => data.receipts
    .filter((r) => status === "all" || r.status === status)
    .filter((r) => `${r.number} ${r.for_description}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date)), [data.receipts, query, status]);
  const upcoming = fees.filter((f) => f.status !== "paid").sort((a, b) => a.due.localeCompare(b.due));
  const tiles: { label: string; value: string; tone: Tone }[] = [
    { label: "Total outstanding", value: fmtMoney(totals.outstanding), tone: totals.outstanding ? "warn" : "good" },
    { label: "Overdue", value: fmtMoney(totals.overdue), tone: totals.overdue ? "danger" : "good" },
    { label: "Upcoming", value: fmtMoney(totals.upcoming), tone: "info" },
    { label: "Credits on account", value: fmtMoney(0), tone: "neutral" },
  ];
  const hasHold = data.holds.some((h) => h.status === "active");
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="My records" title="Fees and payments" description="What you owe, when it's due, and every receipt on your account." actions={<PayDialog fees={fees} onPay={actions.payFees} />} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((tile) => (
          <div key={tile.label} className="rounded-2xl border border-border bg-card p-4 shadow-card">
            <p className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">{tile.label}</p>
            <p className="tnum mt-1 font-heading text-[22px] font-semibold text-foreground">{tile.value}</p>
            <StatusChip tone={tile.tone} className="mt-2">{tile.tone === "danger" ? (hasHold ? "Pay to clear the hold" : "Overdue") : tile.tone === "warn" ? "Not yet paid" : "No action needed"}</StatusChip>
          </div>
        ))}
      </div>
      <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
        <h2 className="mb-3 flex items-center gap-2 font-heading text-[16px] font-semibold text-foreground"><Wallet aria-hidden="true" className="h-4 w-4 text-brand" /> Instalment plan</h2>
        {upcoming.length === 0 ? (
          <EmptyState icon={Wallet} title="Nothing left to pay" compact>Your account is settled for this study period.</EmptyState>
        ) : (
          <ol className="relative space-y-4 border-l border-border pl-5">
            {upcoming.map((f) => (
              <li key={f.id} className="relative">
                <span className={cn("absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full", f.status === "overdue" ? "bg-danger" : "bg-brand")} aria-hidden="true" />
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[13.5px] font-medium text-foreground">{f.description}</p>
                  <StatusChip tone={statusTone(f.status)}>{f.status === "overdue" ? "Overdue" : "Upcoming"}</StatusChip>
                </div>
                <p className="text-[12.5px] text-muted-foreground">{fmtMoney(owing(f))} · due {fmtDate(f.due)}</p>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-3 text-[12.5px] text-muted-foreground">Need more time? Request a payment plan from <Link href="/me/forms" className="font-medium text-brand hover:underline">Forms and requests</Link>.</p>
      </section>
      <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-heading text-[16px] font-semibold text-foreground"><ReceiptIcon aria-hidden="true" className="h-4 w-4 text-brand" /> Receipts</h2>
          <div className="flex flex-wrap gap-2">
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search receipts" aria-label="Search receipts" className="h-9 w-[190px]" />
            <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter receipts by status" className="h-9 rounded-md border border-border bg-card px-2 text-[13px]">
              <option value="all">All statuses</option><option value="paid">Paid</option><option value="pending">Pending</option><option value="refunded">Refunded</option>
            </select>
          </div>
        </div>
        {receipts.length === 0 ? (
          <EmptyState icon={ReceiptIcon} title="No receipts match" compact>Try a different search or status.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-border text-[11.5px] uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 font-semibold">Number</th><th className="py-2 font-semibold">Date</th><th className="py-2 font-semibold">For</th>
                  <th className="py-2 font-semibold">Channel</th><th className="py-2 text-right font-semibold">Amount</th><th className="py-2 text-right font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {receipts.map((r) => (
                  <tr key={r.id} className="border-b border-border last:border-0">
                    <td className="tnum py-2.5 font-medium text-foreground">{r.number}</td>
                    <td className="py-2.5 text-muted-foreground">{fmtDate(r.date)}</td>
                    <td className="py-2.5 text-muted-foreground">{r.for_description}</td>
                    <td className="py-2.5 text-muted-foreground">{r.channel}</td>
                    <td className="tnum py-2.5 text-right text-foreground">{fmtMoney(r.amount)}</td>
                    <td className="py-2.5 text-right"><StatusChip tone={statusTone(r.status)}>{r.status}</StatusChip></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
