import { requirePermission, has } from "@/lib/auth/session";
import { automatedDecisions, obligations, risks } from "@/lib/services/records";
import { Note, PageHeader, Status, Tabs, checkboxClass, cx, control } from "@/components/ui";
import { DataTable, type Row } from "@/components/data-table";
import { ActionForm, Submit } from "@/components/action-form";
import { runDeadlineScanAction, updateObligationAction } from "@/app/actions";
import { day } from "@/lib/format";

export const metadata = { title: "Compliance & risk" };
const TABS = ["obligations", "risks", "decisions"] as const;

export default async function GovernancePage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await requirePermission("governance.view");
  const t = (await searchParams).tab;
  const tab = (TABS as readonly string[]).includes(t ?? "") ? (t as (typeof TABS)[number]) : "obligations";
  const [obs, rks, ads] = await Promise.all([obligations(), risks(), automatedDecisions()]);
  const manage = has(user, "governance.manage");
  const due30 = obs.filter((o) => o.status !== "complete" && o.days_left <= 30).length;
  const overdue = obs.filter((o) => o.status !== "complete" && o.days_left < 0).length;
  const high = rks.filter((r) => r.likelihood * r.impact >= 15).length;

  return (
    <>
      <PageHeader title="Compliance & risk"
        meta={<span>Supports compliance work; it does not guarantee compliance. Verify requirements against TEQSA and ESOS sources.</span>}
        actions={(manage || has(user, "automate.manage")) && <ActionForm action={runDeadlineScanAction}><Submit variant="secondary">Run deadline scan</Submit></ActionForm>} />

      <dl className="mb-6 flex flex-wrap gap-x-12 gap-y-3 rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)] px-5 py-4 text-[14px]">
        <div><dt className="text-xs text-ink-3">Obligations due in 30 days</dt><dd className="mt-0.5 text-[21px] font-semibold text-ink tabular">{due30}</dd></div>
        <div><dt className="text-xs text-ink-3">Overdue</dt><dd className={cx("mt-0.5 text-[21px] font-semibold tabular", overdue ? "text-bad" : "text-ink")}>{overdue}</dd></div>
        <div><dt className="text-xs text-ink-3">High-rated risks</dt><dd className={cx("mt-0.5 text-[21px] font-semibold tabular", high ? "text-warn-ink" : "text-ink")}>{high}</dd></div>
        <div><dt className="text-xs text-ink-3">Automated decisions registered</dt><dd className="mt-0.5 text-[21px] font-semibold text-ink tabular">{ads.length}</dd></div>
      </dl>

      <Tabs current={tab} items={[
        { key: "obligations", label: "Obligation register", href: "/governance", count: obs.length },
        { key: "risks", label: "Risk register", href: "/governance?tab=risks", count: rks.length },
        { key: "decisions", label: "Automated decisions", href: "/governance?tab=decisions", count: ads.length },
      ]} />

      {tab === "obligations" && (
        <DataTable id="obligations" label="Obligation register" rowAnchors exportName="obligations" pageSize={50}
          filters={[{ key: "status", label: "Status", options: ["open", "in_progress", "evidence_submitted", "complete"].map((s) => ({ value: s, label: s.replace(/_/g, " ") })) }]}
          columns={[
            { key: "title", label: "Obligation", hideable: false },
            { key: "source", label: "Source", defaultHidden: true },
            { key: "owner", label: "Owner" },
            { key: "due", label: "Due" },
            { key: "evidence", label: "Evidence", align: "right" },
            { key: "status", label: "Status" },
            ...(manage ? [{ key: "update", label: "Update", sortable: false, hideable: false }] : []),
          ]}
          rows={obs.map((o): Row => {
            const open = o.status !== "complete";
            return {
              id: o.id,
              tone: open && o.days_left < 0 ? "bad" : open && o.days_left <= 30 ? "warn" : undefined,
              text: { title: o.title, source: o.source, owner: o.owner ?? "", due: day(o.due_on), evidence: String(o.evidence_count), status: o.status },
              sort: { due: o.days_left, evidence: o.evidence_count },
              facets: { status: o.status },
              cells: {
                title: <div className="min-w-0 max-w-xl"><p className="font-medium text-ink">{o.title}</p><p className="text-xs text-ink-3"><span className="font-mono">{o.id}</span> · {o.source}</p>{o.notes && <p className="mt-0.5 text-xs text-ink-2">{o.notes}</p>}</div>,
                source: <span className="text-ink-2">{o.source}</span>,
                owner: <span className="text-ink-2">{o.owner ?? "Unassigned"}</span>,
                due: <span className="whitespace-nowrap"><span className="block text-ink-2">{day(o.due_on)}</span>{open && <span className={cx("text-xs", o.days_left < 0 ? "font-medium text-bad" : o.days_left <= 30 ? "font-medium text-warn-ink" : "text-ink-3")}>{o.days_left < 0 ? `${-o.days_left} days overdue` : `${o.days_left} days left`}</span>}</span>,
                evidence: <span className="text-ink-2">{o.evidence_count}</span>,
                status: <Status status={o.status} />,
                update: (
                  <ActionForm action={updateObligationAction} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={o.id} />
                    <select name="status" defaultValue={o.status} className={control({ size: "sm", width: "w-36" })} aria-label={`Status for ${o.id}`}>
                      {["open", "in_progress", "evidence_submitted", "complete"].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1).replace(/_/g, " ")}</option>)}
                    </select>
                    <label className="flex items-center gap-1 whitespace-nowrap text-xs text-ink-2"><input type="checkbox" name="evidence" className={checkboxClass} /> Evidence</label>
                    <Submit size="sm" variant="ghost">Save</Submit>
                  </ActionForm>
                ),
              },
            };
          })} />
      )}

      {tab === "risks" && (
        <DataTable id="risks" label="Risk register" rowAnchors exportName="risks"
          columns={[
            { key: "title", label: "Risk", hideable: false },
            { key: "rating", label: "Rating", align: "right" },
            { key: "owner", label: "Owner" },
            { key: "reviewed", label: "Reviewed", defaultHidden: true },
            { key: "status", label: "Status" },
          ]}
          rows={rks.map((r): Row => {
            const score = r.likelihood * r.impact;
            return {
              id: r.id,
              tone: score >= 15 ? "bad" : undefined,
              text: { title: r.title, rating: String(score), owner: r.owner ?? "", reviewed: day(r.reviewed_on), status: r.status },
              sort: { rating: score },
              cells: {
                title: <div className="min-w-0 max-w-xl"><p className="font-medium text-ink">{r.title}</p><p className="text-xs text-ink-3">{r.category} · Treatment: {r.treatment}</p></div>,
                rating: <span className="whitespace-nowrap"><span className={cx("font-semibold", score >= 15 ? "text-bad" : score >= 8 ? "text-warn-ink" : "text-ink")}>{score}</span><span className="ml-1.5 text-xs text-ink-3">L{r.likelihood} × I{r.impact}</span></span>,
                owner: <span className="text-ink-2">{r.owner ?? "—"}</span>,
                reviewed: <span className="text-ink-2">{day(r.reviewed_on)}</span>,
                status: <Status status={r.status} />,
              },
            };
          })} />
      )}

      {tab === "decisions" && (
        <div className="max-w-4xl">
          <Note tone="info">Privacy Act transparency duties for automated decisions apply from 10 December 2026. Confirm which apply to MIHE.</Note>
          <ul className="mt-4 divide-y divide-line rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)] px-5">
            {ads.map((a) => (
              <li key={a.id} className="grid gap-x-8 gap-y-2 py-4 text-[14px] md:grid-cols-[240px_minmax(0,1fr)]">
                <div><p className="font-medium text-ink">{a.name}</p>{a.significant_effect && <p className="mt-1 text-xs font-medium text-warn-ink">Significant effect</p>}</div>
                <dl className="grid gap-y-1.5 sm:grid-cols-[120px_minmax(0,1fr)]">
                  <dt className="text-xs text-ink-3">Information used</dt><dd className="text-ink-2">{a.information_used}</dd>
                  <dt className="text-xs text-ink-3">AI involvement</dt><dd className="text-ink-2">{a.ai_involvement}</dd>
                  <dt className="text-xs text-ink-3">Human oversight</dt><dd className="text-ink">{a.human_oversight}</dd>
                </dl>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
