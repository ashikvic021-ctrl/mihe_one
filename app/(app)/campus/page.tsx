import { requirePermission, has } from "@/lib/auth/session";
import { campusAssets } from "@/lib/services/records";
import { Field, PageHeader, Status, selectClass, textareaClass, cx } from "@/components/ui";
import { DataTable, type Row } from "@/components/data-table";
import { ActionForm, Submit } from "@/components/action-form";
import { markRepairedAction, reportFaultAction } from "@/app/actions";

export const metadata = { title: "Assets & work orders" };

export default async function CampusPage() {
  const user = await requirePermission("campus.view");
  const assets = await campusAssets();
  const canRepair = ["it_facilities", "operations_manager"].includes(user.role);
  const faults = assets.filter((a) => a.status !== "operational").length;
  const orders = assets.reduce((n, a) => n + a.open_orders, 0);
  return (
    <>
      <PageHeader title="Assets & work orders" meta={<span className="tabular">{assets.length} assets · {faults} not operational · {orders} open work orders · 24-hour repair SLA</span>} />
      <div className={cx("grid gap-6", has(user, "campus.report_fault") && "xl:grid-cols-[minmax(0,1fr)_300px]")}>
        <DataTable id="assets" label="Assets" exportName="assets"
          filters={[
            { key: "campus", label: "Campus", options: [...new Set(assets.map((a) => a.campus))].map((c) => ({ value: c, label: c })) },
            { key: "status", label: "Status", options: ["operational", "fault", "maintenance", "retired"].map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) })) },
          ]}
          columns={[
            { key: "name", label: "Asset", hideable: false },
            { key: "category", label: "Category", defaultHidden: true },
            { key: "location", label: "Location" },
            { key: "orders", label: "Open work orders", align: "right" },
            { key: "status", label: "Status" },
            ...(canRepair ? [{ key: "action", label: "", sortable: false, hideable: false }] : []),
          ]}
          rows={assets.map((a): Row => ({
            id: a.id,
            tone: a.status === "fault" ? "bad" : undefined,
            text: { name: a.name, category: a.category, location: `${a.room}, ${a.campus}`, orders: String(a.open_orders), status: a.status },
            sort: { orders: a.open_orders },
            facets: { campus: a.campus, status: a.status },
            cells: {
              name: <div><p className="font-medium text-ink">{a.name}</p><p className="font-mono text-[12px] text-ink-3">{a.id}</p></div>,
              category: <span className="text-ink-2">{a.category}</span>,
              location: <span className="text-ink-2">{a.room} · {a.campus}</span>,
              orders: <span className={a.open_orders ? "font-medium text-ink" : "text-ink-4"}>{a.open_orders}</span>,
              status: <Status status={a.status} />,
              action: canRepair && a.status !== "operational" ? <ActionForm action={markRepairedAction}><input type="hidden" name="asset_id" value={a.id} /><Submit size="sm" variant="secondary">Verify repair</Submit></ActionForm> : null,
            },
          }))} />
        {has(user, "campus.report_fault") && (
          <aside id="report-fault" className="scroll-mt-20 self-start rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)] p-5" aria-labelledby="h-fault">
            <h2 id="h-fault" className="text-[16px] font-semibold text-ink">Report a fault</h2>
            <p className="mb-4 mt-0.5 text-[14px] text-ink-3">Marks the asset and opens a work order.</p>
            <ActionForm action={reportFaultAction} resetOnSuccess className="space-y-3.5">
              <Field label="Asset" htmlFor="asset_id" required>
                <select id="asset_id" name="asset_id" className={selectClass}>{assets.map((a) => <option key={a.id} value={a.id}>{a.name} · {a.room}</option>)}</select>
              </Field>
              <Field label="Problem" htmlFor="fault-description" required error="Describe the problem.">
                <textarea id="fault-description" name="description" required rows={3} className={textareaClass} />
              </Field>
              <Submit>Create work order</Submit>
            </ActionForm>
          </aside>
        )}
      </div>
    </>
  );
}
