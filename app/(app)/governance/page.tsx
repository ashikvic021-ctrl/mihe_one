import { requirePermission, has } from "@/lib/auth/session";
import { automatedDecisions, obligations, risks } from "@/lib/services/records";
import { Badge, Card, CardHeader, PageHeader, StatusBadge, Table, cx } from "@/components/ui";
import { ActionForm, Submit } from "@/components/action-form";
import { runDeadlineScanAction, updateObligationAction } from "@/app/actions";
import { day } from "@/lib/format";

export const metadata = { title: "Compliance & risk" };

export default async function GovernancePage() {
  const user = await requirePermission("governance.view");
  const [obs, rks, ads] = await Promise.all([obligations(), risks(), automatedDecisions()]);
  const manage = has(user, "governance.manage");
  return (
    <>
      <PageHeader eyebrow="MIHE Governance" title="Compliance & risk" description="Regulatory obligations as monitored records with owners, deadlines and evidence. MIHE ONE supports compliance work; it does not guarantee compliance. Verify every requirement against TEQSA and ESOS sources."
        actions={(manage || has(user, "automate.manage")) && <ActionForm action={runDeadlineScanAction}><Submit variant="secondary" size="sm">Run deadline scan now</Submit></ActionForm>} />
      <Card className="mb-6">
        <CardHeader title="Obligation register" description="A scheduled scan creates owner tasks for anything due within 30 days" />
        <Table>
          <thead><tr><th>Obligation</th><th>Owner</th><th>Due</th><th>Evidence</th><th>Status</th>{manage && <th>Update</th>}</tr></thead>
          <tbody>
            {obs.map((o) => (
              <tr key={o.id} id={o.id}>
                <td className="max-w-lg"><p className="font-medium text-ink">{o.title}</p><p className="text-xs text-ink-3">{o.id} · {o.source}</p>{o.notes && <p className="mt-0.5 text-xs text-ink-2">{o.notes}</p>}</td>
                <td className="text-xs text-ink-2">{o.owner}</td>
                <td className={cx("whitespace-nowrap text-xs", o.status !== "complete" && o.days_left < 0 ? "font-medium text-bad" : o.status !== "complete" && o.days_left <= 30 ? "font-medium text-warn" : "text-ink-2")}>{day(o.due_on)}<br />{o.status !== "complete" && (o.days_left < 0 ? `${-o.days_left} days overdue` : `${o.days_left} days left`)}</td>
                <td className="text-xs tabular">{o.evidence_count} files</td>
                <td><StatusBadge status={o.status} /></td>
                {manage && (
                  <td>
                    <ActionForm action={updateObligationAction} className="flex flex-col gap-1.5">
                      <input type="hidden" name="id" value={o.id} />
                      <select name="status" defaultValue={o.status} className="h-8 rounded-md border border-line-strong bg-surface px-2 text-xs" aria-label={`Status for ${o.id}`}>
                        {["open", "in_progress", "evidence_submitted", "complete"].map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
                      </select>
                      <label className="flex items-center gap-1 text-xs text-ink-2"><input type="checkbox" name="evidence" /> Evidence added</label>
                      <Submit size="sm" variant="secondary">Save</Submit>
                    </ActionForm>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <Card>
          <CardHeader title="Risk register" description="Rating = likelihood × impact (1–25)" />
          <Table>
            <thead><tr><th>Risk</th><th>Rating</th><th>Owner</th><th>Status</th></tr></thead>
            <tbody>
              {rks.map((r) => {
                const score = r.likelihood * r.impact;
                return (
                  <tr key={r.id} id={r.id}>
                    <td className="max-w-md"><p className="font-medium text-ink">{r.title}</p><p className="text-xs text-ink-3">{r.category} · Treatment: {r.treatment}</p></td>
                    <td><Badge tone={score >= 15 ? "bad" : score >= 8 ? "warn" : "good"}>{score} · L{r.likelihood} × I{r.impact}</Badge></td>
                    <td className="text-xs text-ink-2">{r.owner}</td>
                    <td><StatusBadge status={r.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </Card>
        <Card>
          <CardHeader title="Automated decision register" description="Privacy Act transparency duties for automated decisions apply from 10 December 2026. Check which apply to MIHE." />
          <ul className="divide-y divide-line">
            {ads.map((a) => (
              <li key={a.id} className="px-5 py-3 text-sm">
                <p className="flex items-center gap-2 font-medium text-ink">{a.name}{a.significant_effect && <Badge tone="warn">Significant effect</Badge>}</p>
                <p className="mt-1 text-xs text-ink-3">Uses: {a.information_used}</p>
                <p className="text-xs text-ink-3">AI involvement: {a.ai_involvement}</p>
                <p className="text-xs text-ink-2">Human oversight: {a.human_oversight}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
