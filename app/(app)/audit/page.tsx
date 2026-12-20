import { requirePermission } from "@/lib/auth/session";
import { listAudit } from "@/lib/services/work";
import { Button, PageHeader, control } from "@/components/ui";
import { DataTable, type Row } from "@/components/data-table";
import { when, humanize } from "@/lib/format";

export const metadata = { title: "Audit trail" };

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requirePermission("audit.view");
  const { q } = await searchParams;
  const list = await listAudit({ q });
  const actions = [...new Set(list.map((a) => a.action.split(".")[0]))].sort();
  return (
    <>
      <PageHeader title="Audit trail" meta={<span>Append-only. The database rejects any update or delete.</span>}
        actions={<form className="flex gap-2"><input name="q" defaultValue={q} placeholder="Search the full trail" className={control({ width: "w-64" })} aria-label="Search the full audit trail" /><Button variant="secondary">Search</Button></form>} />
      <DataTable id="audit" label="Audit trail" exportName="audit-trail" stickyHeader pageSize={50} search="Filter these entries"
        filters={[{ key: "area", label: "Area", options: actions.map((a) => ({ value: a, label: humanize(a) })) }]}
        columns={[
          { key: "when", label: "When" },
          { key: "who", label: "Who" },
          { key: "action", label: "Action", hideable: false },
          { key: "record", label: "Record" },
          { key: "detail", label: "Detail" },
        ]}
        rows={list.map((a): Row => {
          const detail = Object.keys(a.detail).length ? JSON.stringify(a.detail) : "";
          const record = a.subject_type ? `${humanize(a.subject_type)} ${a.subject_id ?? ""}` : "";
          return {
            id: a.id,
            text: { when: when(a.occurred_at), who: a.actor_label, action: a.action, record, detail },
            sort: { when: new Date(a.occurred_at).getTime() },
            facets: { area: a.action.split(".")[0] },
            cells: {
              when: <span className="whitespace-nowrap text-ink-2 tabular">{when(a.occurred_at)}</span>,
              who: <span className="text-ink">{a.actor_label}</span>,
              action: <code className="font-mono text-xs text-ink">{a.action}</code>,
              record: <span className="text-ink-2">{a.subject_type ? <>{humanize(a.subject_type)} <span className="font-mono text-xs text-ink-3">{a.subject_id?.slice(0, 12)}</span></> : "—"}</span>,
              detail: <span className="block max-w-sm truncate font-mono text-xs text-ink-3" title={detail}>{detail}</span>,
            },
          };
        })} />
    </>
  );
}
