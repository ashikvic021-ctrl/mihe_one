import Link from "next/link";
import { requirePermission, has } from "@/lib/auth/session";
import { executionDetail, executions, integrations, workflows } from "@/lib/services/automate";
import { STEP_LABELS } from "@/lib/workflow/engine";
import { Badge, Card, CardHeader, Empty, PageHeader, StatusBadge, Table, Tabs } from "@/components/ui";
import { ActionForm, Submit } from "@/components/action-form";
import { retryExecutionAction, toggleIntegrationAction, toggleWorkflowAction } from "@/app/actions";
import { relative, when } from "@/lib/format";

export const metadata = { title: "MIHE Automate" };

const LEVELS: Record<string, string> = { L1: "Read & explain", L2: "Draft & recommend", L3: "Pre-approved low-risk actions", L4: "Acts only after human approval" };

export default async function AutomatePage({ searchParams }: { searchParams: Promise<{ view?: string; run?: string }> }) {
  const user = await requirePermission("automate.view");
  const sp = await searchParams;
  const view = sp.view === "all" ? "all" : "attention";
  const manage = has(user, "automate.manage");
  const [wfs, exs, ints, detail] = await Promise.all([workflows(), executions(view), integrations(), sp.run && /^[0-9a-f-]{36}$/.test(sp.run) ? executionDetail(sp.run) : null]);
  return (
    <>
      <PageHeader eyebrow="MIHE Automate" title="Workflow automation" description="Institutional events trigger versioned workflows. Each event runs once (idempotency), approvals pause the run, failures wait visibly for retry, and any workflow can be paused instantly." />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <div>
            <Tabs current={view} items={[{ key: "attention", label: "Needs attention", href: "/automate" }, { key: "all", label: "Recent runs", href: "/automate?view=all" }]} />
            <Card>
              {exs.length === 0 ? <Empty title="Nothing needs attention">Every automation completed successfully.</Empty> : (
                <Table>
                  <thead><tr><th>Workflow</th><th>Event</th><th>Started</th><th>Attempts</th><th>Status</th><th /></tr></thead>
                  <tbody>
                    {exs.map((e) => (
                      <tr key={e.id}>
                        <td><Link href={`/automate?view=${view}&run=${e.id}`} className="font-medium text-ink hover:text-teal">{e.workflow}</Link>{e.last_error && <p className="max-w-sm text-xs text-bad">{e.last_error}</p>}</td>
                        <td><code className="font-mono text-xs text-ink-2">{e.event_type}</code></td>
                        <td className="whitespace-nowrap text-xs text-ink-2">{relative(e.started_at)}</td>
                        <td className="text-xs tabular">{e.attempts}</td>
                        <td><StatusBadge status={e.status} /></td>
                        <td className="text-right">{manage && ["failed", "skipped"].includes(e.status) && (
                          <ActionForm action={retryExecutionAction}><input type="hidden" name="id" value={e.id} /><Submit size="sm" variant="accent">Retry</Submit></ActionForm>
                        )}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card>
          </div>

          {detail && (
            <Card>
              <CardHeader title={`Run log · ${detail.workflow}`} description={`${detail.event_type} · started ${when(detail.started_at)} · ${detail.attempts} attempt(s)`} action={<StatusBadge status={detail.status} />} />
              <ol className="divide-y divide-line">
                {detail.logs.map((l) => (
                  <li key={l.id} className="flex items-start gap-3 px-5 py-2.5 text-sm"><StatusBadge status={l.status} /><span className="flex-1 text-ink">{l.message}</span><span className="whitespace-nowrap text-xs text-ink-3">{when(l.occurred_at)}</span></li>
                ))}
              </ol>
            </Card>
          )}

          <Card>
            <CardHeader title="Workflow catalogue" description="Definitions are versioned data, not hard-coded procedures" />
            <ul className="divide-y divide-line">
              {wfs.map((w) => (
                <li key={w.id} id={w.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 max-w-2xl">
                      <p className="flex flex-wrap items-center gap-2 font-medium text-ink">{w.name}<Badge tone="navy">{w.automation_level}</Badge>{!w.enabled && <Badge tone="bad">Paused</Badge>}</p>
                      <p className="mt-1 text-sm text-ink-3">{w.description}</p>
                      <p className="mt-1 text-xs text-ink-3">Trigger <code className="font-mono">{w.trigger_event}</code> · v{w.version} · owner {w.owner} · {w.runs_30} runs in 30 days · {LEVELS[w.automation_level]}</p>
                      <ol className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                        {w.steps.map((s, i) => (
                          <li key={i} className="flex items-center gap-1.5">
                            {i > 0 && <span className="text-ink-3" aria-hidden>→</span>}
                            <span className="rounded-md border border-line bg-surface-2 px-2 py-0.5 text-ink-2">{STEP_LABELS[s.type]}{s.when ? " (if)" : ""}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                    {manage && (
                      <ActionForm action={toggleWorkflowAction}>
                        <input type="hidden" name="id" value={w.id} /><input type="hidden" name="enabled" value={String(!w.enabled)} />
                        <Submit size="sm" variant={w.enabled ? "danger" : "accent"}>{w.enabled ? "Pause" : "Resume"}</Submit>
                      </ActionForm>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Integrations" description="All adapters are mocks in Stage 1. No live MIHE system is connected." />
            <ul className="divide-y divide-line">
              {ints.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div><p className="text-sm font-medium text-ink">{i.name}</p><p className="text-xs text-ink-3"><Badge>{i.mode}</Badge> checked {relative(i.last_checked_at)}</p></div>
                  <div className="flex items-center gap-2">
                    <Badge tone={i.healthy ? "good" : "bad"}>{i.healthy ? "Healthy" : "Down"}</Badge>
                    {manage && (
                      <ActionForm action={toggleIntegrationAction}><input type="hidden" name="id" value={i.id} /><input type="hidden" name="healthy" value={String(!i.healthy)} /><Submit size="sm" variant="ghost">{i.healthy ? "Simulate outage" : "Restore"}</Submit></ActionForm>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="p-5 text-sm">
            <h3 className="font-medium text-ink">Automation authority levels</h3>
            <dl className="mt-2 space-y-1.5 text-xs">{Object.entries(LEVELS).map(([k, v]) => <div key={k} className="flex gap-2"><dt className="w-6 font-semibold text-ink">{k}</dt><dd className="text-ink-3">{v}</dd></div>)}</dl>
            <p className="mt-3 text-xs text-ink-3">No automation may make final academic decisions, cancel enrolments or CoEs, approve payments, determine complaints or make clinical decisions.</p>
          </Card>
        </div>
      </div>
    </>
  );
}
