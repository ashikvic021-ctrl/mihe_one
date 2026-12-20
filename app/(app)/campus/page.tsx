import { requirePermission, has } from "@/lib/auth/session";
import { campusAssets } from "@/lib/services/records";
import { Card, CardHeader, PageHeader, StatusBadge, Table, inputClass, labelClass } from "@/components/ui";
import { ActionForm, Submit } from "@/components/action-form";
import { markRepairedAction, reportFaultAction } from "@/app/actions";

export const metadata = { title: "Campus" };

export default async function CampusPage() {
  const user = await requirePermission("campus.view");
  const assets = await campusAssets();
  const canRepair = ["it_facilities", "operations_manager"].includes(user.role);
  return (
    <>
      <PageHeader eyebrow="MIHE Campus" title="Assets & work orders" description="Each asset has a QR code in its room. A scan opens a fault report that marks the asset and creates a work order with a 24-hour SLA." />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card>
          <Table>
            <thead><tr><th>Asset</th><th>Location</th><th>Open work orders</th><th>Status</th><th /></tr></thead>
            <tbody>{assets.map((a) => (
              <tr key={a.id}>
                <td><p className="font-medium text-ink">{a.name}</p><p className="font-mono text-xs text-ink-3">{a.id}</p></td>
                <td className="text-xs text-ink-2">{a.room}, {a.campus}</td>
                <td className="text-xs tabular">{a.open_orders}</td>
                <td><StatusBadge status={a.status} /></td>
                <td className="text-right">{canRepair && a.status !== "operational" && (
                  <ActionForm action={markRepairedAction}><input type="hidden" name="asset_id" value={a.id} /><Submit size="sm" variant="accent">Verify repair</Submit></ActionForm>
                )}</td>
              </tr>
            ))}</tbody>
          </Table>
        </Card>
        {has(user, "campus.report_fault") && (
          <Card className="h-fit">
            <CardHeader title="Report a fault" />
            <ActionForm action={reportFaultAction} resetOnSuccess className="space-y-2 p-5">
              <label className={labelClass} htmlFor="asset_id">Asset</label>
              <select id="asset_id" name="asset_id" className={inputClass}>{assets.map((a) => <option key={a.id} value={a.id}>{a.name} — {a.room}</option>)}</select>
              <textarea name="description" required rows={3} className={`${inputClass} h-auto py-2`} placeholder="Describe the problem" aria-label="Description" />
              <Submit size="sm">Create work order</Submit>
            </ActionForm>
          </Card>
        )}
      </div>
    </>
  );
}
