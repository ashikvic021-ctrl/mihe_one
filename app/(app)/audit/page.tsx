import { requirePermission } from "@/lib/auth/session";
import { listAudit } from "@/lib/services/work";
import { Card, PageHeader, Table, inputClass } from "@/components/ui";
import { when, humanize } from "@/lib/format";

export const metadata = { title: "Audit trail" };

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requirePermission("audit.view");
  const { q } = await searchParams;
  const list = await listAudit({ q });
  return (
    <>
      <PageHeader eyebrow="MIHE Governance" title="Audit trail" description="Append-only record of sign-ins, decisions, record views and automation activity. The database rejects any update or delete." />
      <form className="mb-4 max-w-md"><input name="q" defaultValue={q} placeholder="Filter by action, person or record…" className={inputClass} aria-label="Filter audit trail" /></form>
      <Card>
        <Table>
          <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Record</th><th>Detail</th></tr></thead>
          <tbody>
            {list.map((a) => (
              <tr key={a.id}>
                <td className="whitespace-nowrap text-xs text-ink-2">{when(a.occurred_at)}</td>
                <td className="text-ink">{a.actor_label}</td>
                <td><code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-xs">{a.action}</code></td>
                <td className="text-xs text-ink-2">{a.subject_type ? `${humanize(a.subject_type)} ${a.subject_id?.slice(0, 12) ?? ""}` : "—"}</td>
                <td className="max-w-sm truncate font-mono text-xs text-ink-3">{Object.keys(a.detail).length ? JSON.stringify(a.detail) : ""}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
