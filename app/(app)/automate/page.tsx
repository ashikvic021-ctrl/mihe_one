import Link from "next/link";
import { Bell, CircleCheck, CircleSlash, GitBranch, ListChecks, Plug, Stamp, Wrench, Zap, type LucideIcon } from "lucide-react";
import { requirePermission, has } from "@/lib/auth/session";
import { executionDetail, executions, integrations, workflows } from "@/lib/services/automate";
import { STEP_LABELS, type Step } from "@/lib/workflow/engine";
import { Eyebrow, Note, PageHeader, Status, Tabs, Timeline, cx } from "@/components/ui";
import { DataTable, type Row } from "@/components/data-table";
import { ActionForm, Submit } from "@/components/action-form";
import { retryExecutionAction, toggleIntegrationAction, toggleWorkflowAction } from "@/app/actions";
import { relative, when as fmtWhen } from "@/lib/format";
import { PERMISSIONS } from "@/lib/auth/permissions";

export const metadata = { title: "Automation Studio" };

const LEVELS: Record<string, string> = { L1: "Read & explain", L2: "Draft & recommend", L3: "Pre-approved low-risk actions", L4: "Acts only after human approval" };
const STEP_ICON: Record<Step["type"], LucideIcon> = { create_task: ListChecks, request_approval: Stamp, notify: Bell, integration: Plug, set_asset_status: Wrench };
const TABS = ["workflows", "runs", "integrations"] as const;
const UUID = /^[0-9a-f-]{36}$/;

function stepSummary(s: Step): string {
  switch (s.type) {
    case "create_task": return `${s.title.replace(/\{\{[^}]+\}\}/g, "…")} · ${s.assignee ? "named owner" : s.team ?? "team"} · ${s.priority} · due in ${s.due_in_hours}h`;
    case "request_approval": return `${s.title.replace(/\{\{[^}]+\}\}/g, "…")} · needs “${PERMISSIONS[s.required_permission as keyof typeof PERMISSIONS] ?? s.required_permission}”`;
    case "notify": return `${s.channel === "in_app" ? "In-app" : s.channel === "email_simulated" ? "Email (simulated)" : "SMS (simulated)"} to ${s.to.startsWith("team:") ? s.to.slice(5) : s.to.includes("{{") ? "the person in the event" : "a named user"}`;
    case "integration": return `${s.integration} · ${s.operation}`;
    case "set_asset_status": return `Set asset to ${s.status}`;
  }
}

export default async function AutomatePage({ searchParams }: { searchParams: Promise<{ tab?: string; wf?: string; run?: string; view?: string }> }) {
  const user = await requirePermission("automate.view");
  const sp = await searchParams;
  const tab = (TABS as readonly string[]).includes(sp.tab ?? "") ? (sp.tab as (typeof TABS)[number]) : sp.run ? "runs" : "workflows";
  const manage = has(user, "automate.manage");
  const [wfs, attention, recent, ints, detail] = await Promise.all([
    workflows(), executions("attention"), executions("all"), integrations(),
    sp.run && UUID.test(sp.run) ? executionDetail(sp.run) : null,
  ]);
  const failing = attention.filter((e) => ["failed", "skipped"].includes(e.status));
  const selected = wfs.find((w) => w.id === sp.wf) ?? wfs[0];
  const runs30 = wfs.reduce((n, w) => n + w.runs_30, 0);
  const unhealthy = ints.filter((i) => !i.healthy).length;

  const retry = (id: string) => (
    <ActionForm action={retryExecutionAction}><input type="hidden" name="id" value={id} /><Submit size="sm" variant="secondary">Retry</Submit></ActionForm>
  );

  return (
    <>
      <PageHeader title="Automation Studio"
        meta={<><span className="tabular">{wfs.length} workflows · {wfs.filter((w) => w.enabled).length} live</span><span className="text-ink-4" aria-hidden>·</span><span className="tabular">{runs30} runs in 30 days</span>{unhealthy > 0 && <><span className="text-ink-4" aria-hidden>·</span><span className="text-bad">{unhealthy} integration{unhealthy === 1 ? "" : "s"} down</span></>}</>} />

      <Tabs current={tab} items={[
        { key: "workflows", label: "Workflows", href: "/automate", count: wfs.length },
        { key: "runs", label: "Run history", href: "/automate?tab=runs", count: failing.length || undefined },
        { key: "integrations", label: "Integrations", href: "/automate?tab=integrations", count: ints.length },
      ]} />

      {failing.length > 0 && tab !== "runs" && (
        <div className="mb-6 rounded-lg border border-bad/25 bg-bad-bg/50" role="region" aria-label="Runs that need attention">
          <p className="px-4 pb-1 pt-3 text-[14px] font-medium text-bad">{failing.length} run{failing.length === 1 ? " needs" : "s need"} attention</p>
          <ul className="divide-y divide-bad/10">
            {failing.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 text-[14px]">
                <Link href={`/automate?run=${e.id}`} className="min-w-0 flex-1">
                  <span className="font-medium text-ink hover:text-teal-strong">{e.workflow}</span>
                  {e.last_error && <span className="block text-xs text-bad">{e.last_error}</span>}
                </Link>
                <span className="text-xs text-ink-3">{relative(e.started_at)} · attempt {e.attempts}</span>
                {manage && retry(e.id)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === "workflows" && selected && (
        <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <nav aria-label="Workflows" className="self-start rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)] p-2">
            <ul className="space-y-0.5">
              {wfs.map((w) => {
                const on = w.id === selected.id;
                return (
                  <li key={w.id}>
                    <Link href={`/automate?wf=${w.id}`} aria-current={on ? "page" : undefined} className={cx("block rounded-md px-3 py-2", on ? "bg-surface-2" : "hover:bg-surface-2/60")}>
                      <span className="flex items-center gap-2 text-[14px] font-medium text-ink"><span className={cx("size-1.5 shrink-0 rounded-full", !w.enabled ? "bg-ink-4" : w.failed ? "bg-bad" : "bg-good")} aria-hidden /><span className="truncate">{w.name}</span></span>
                      <span className="mt-0.5 block truncate pl-3.5 font-mono text-[12px] text-ink-3">{w.trigger_event}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-4 rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)] p-5">
              <div className="min-w-0">
                <h2 className="text-[20px] font-semibold tracking-[-0.01em] text-ink">{selected.name}</h2>
                <p className="mt-1 max-w-2xl text-[14px] text-ink-3">{selected.description}</p>
              </div>
              {manage && (
                <ActionForm action={toggleWorkflowAction}>
                  <input type="hidden" name="id" value={selected.id} /><input type="hidden" name="enabled" value={String(!selected.enabled)} />
                  <Submit size="sm" variant={selected.enabled ? "danger" : "primary"}>{selected.enabled ? "Pause workflow" : "Resume workflow"}</Submit>
                </ActionForm>
              )}
            </div>

            <div className="mt-4 grid gap-4 2xl:grid-cols-[minmax(0,1fr)_280px]">
              {/* Canvas */}
              <div className="min-w-0 rounded-[10px] border border-line bg-surface bg-[radial-gradient(var(--line)_1px,transparent_1px)] bg-[length:16px_16px] p-6" aria-label="Workflow steps">
                <ol className="mx-auto flex max-w-md flex-col items-stretch">
                  <li><Node icon={Zap} kind="Trigger" title="When this event happens" detail={selected.trigger_event} mono tone="navy" /></li>
                  {selected.steps.map((s, i) => (
                    <li key={i} className="flex flex-col items-stretch">
                      <Connector />
                      {s.when && (
                        <>
                          <div className="mx-auto flex items-center gap-2 rounded-full border border-line-strong bg-surface px-3 py-1 text-xs text-ink-2">
                            <GitBranch className="size-3.5 text-ink-3" aria-hidden />
                            Only if <code className="font-mono text-[12px]">{s.when.path.replace(/^payload\./, "")} = {String(s.when.equals)}</code>
                            <span className="text-ink-4">· else skip</span>
                          </div>
                          <Connector />
                        </>
                      )}
                      <Node icon={STEP_ICON[s.type]} kind={`Step ${i + 1}`} title={STEP_LABELS[s.type]} detail={stepSummary(s)} tone={s.type === "request_approval" ? "approval" : "default"} />
                      {s.type === "request_approval" && (
                        <div className="mt-2 grid grid-cols-2 gap-2 text-center text-[12px]">
                          <span className="inline-flex items-center justify-center gap-1 rounded-md bg-good-bg px-2 py-1 text-good"><CircleCheck className="size-3" aria-hidden />Approved: continue</span>
                          <span className="inline-flex items-center justify-center gap-1 rounded-md bg-surface-2 px-2 py-1 text-ink-3"><CircleSlash className="size-3" aria-hidden />Rejected: stop</span>
                        </div>
                      )}
                    </li>
                  ))}
                  <li className="flex flex-col items-center"><Connector /><span className="rounded-full bg-surface-3 px-3 py-1 text-xs text-ink-3">End</span></li>
                </ol>
              </div>

              {/* Configuration */}
              <aside className="space-y-6 self-start rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)] p-5" aria-label="Workflow configuration">
                <div>
                  <Eyebrow className="mb-2">Configuration</Eyebrow>
                  <dl className="space-y-2 text-[14px]">
                    <div className="flex justify-between gap-3"><dt className="text-ink-3">State</dt><dd><Status status={selected.enabled ? "active" : "paused"} tone={selected.enabled ? "good" : "neutral"} label={selected.enabled ? "Published" : "Paused"} /></dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-ink-3">Version</dt><dd className="text-ink tabular">v{selected.version}</dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-ink-3">Owner</dt><dd className="text-right text-ink">{selected.owner ?? "—"}</dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-ink-3">Authority</dt><dd className="text-right text-ink">{selected.automation_level} · {LEVELS[selected.automation_level]}</dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-ink-3">Runs, 30 days</dt><dd className="text-ink tabular">{selected.runs_30}</dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-ink-3">Need attention</dt><dd className={cx("tabular", selected.failed ? "font-medium text-bad" : "text-ink")}>{selected.failed}</dd></div>
                  </dl>
                </div>
                <div className="border-t border-line pt-5">
                  <Eyebrow className="mb-3">Recent runs</Eyebrow>
                  <Timeline empty="No runs yet."
                    items={recent.filter((e) => e.workflow_id === selected.id).slice(0, 6).map((e) => ({
                      id: e.id, tone: e.status === "completed" ? "good" : ["failed", "skipped"].includes(e.status) ? "bad" : "warn",
                      title: <Link href={`/automate?run=${e.id}`} className="hover:text-teal-strong">{relative(e.started_at)}</Link>,
                      meta: <Status status={e.status} className="text-xs" />,
                    }))} />
                </div>
                <Note>Definitions are versioned data in the database. Drafts, side-by-side version history and dry-run simulation arrive with the visual editor (Release 4).</Note>
              </aside>
            </div>
          </div>
        </div>
      )}

      {tab === "runs" && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <DataTable id="runs" label="Workflow runs" exportName="workflow-runs"
            filters={[{ key: "status", label: "Status", options: ["completed", "waiting_approval", "failed", "skipped", "running"].map((s) => ({ value: s, label: s.replace("_", " ") })) }]}
            columns={[
              { key: "workflow", label: "Workflow", hideable: false },
              { key: "event", label: "Event" },
              { key: "started", label: "Started" },
              { key: "attempts", label: "Attempts", align: "right" },
              { key: "status", label: "Status" },
              ...(manage ? [{ key: "action", label: "", sortable: false, hideable: false }] : []),
            ]}
            rows={recent.map((e): Row => ({
              id: e.id,
              tone: ["failed", "skipped"].includes(e.status) ? "bad" : undefined,
              text: { workflow: e.workflow, event: e.event_type, started: fmtWhen(e.started_at), attempts: String(e.attempts), status: e.status },
              sort: { started: new Date(e.started_at).getTime(), attempts: e.attempts },
              facets: { status: e.status },
              cells: {
                workflow: <div className="min-w-0"><Link href={`/automate?run=${e.id}`} className={cx("font-medium hover:text-teal-strong", sp.run === e.id ? "text-teal-strong" : "text-ink")}>{e.workflow}</Link>{e.last_error && <p className="max-w-sm truncate text-xs text-bad">{e.last_error}</p>}</div>,
                event: <code className="font-mono text-xs text-ink-3">{e.event_type}</code>,
                started: <span className="whitespace-nowrap text-ink-2">{relative(e.started_at)}</span>,
                attempts: <span className="text-ink-2">{e.attempts}</span>,
                status: <Status status={e.status} />,
                action: manage && ["failed", "skipped"].includes(e.status) ? retry(e.id) : null,
              },
            }))} />
          <aside aria-label="Run log" className="self-start rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)] p-5">
            {detail ? (
              <>
                <Eyebrow>Run log</Eyebrow>
                <h2 className="mt-1 text-[16px] font-semibold text-ink">{detail.workflow}</h2>
                <p className="mb-4 mt-0.5 text-xs text-ink-3"><code className="font-mono">{detail.event_type}</code> · {fmtWhen(detail.started_at)} · {detail.attempts} attempt{detail.attempts === 1 ? "" : "s"}</p>
                <Timeline items={detail.logs.map((l) => ({ id: l.id, tone: l.status === "ok" ? "good" : l.status === "failed" ? "bad" : "warn", title: l.message, meta: `${fmtWhen(l.occurred_at)} · ${l.status}` }))} />
              </>
            ) : <p className="py-6 text-[14px] text-ink-3">Select a run to see its step-by-step log.</p>}
          </aside>
        </div>
      )}

      {tab === "integrations" && (
        <div className="max-w-3xl">
          <ul className="divide-y divide-line rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)] px-5">
            {ints.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                <span className="min-w-0 flex-1"><span className="block text-[14.5px] font-medium text-ink">{i.name}</span><span className="text-xs text-ink-3">{i.mode === "mock" ? "Mock adapter" : i.mode} · checked {relative(i.last_checked_at)}</span></span>
                <Status status={i.healthy ? "ok" : "fault"} label={i.healthy ? "Healthy" : "Down"} />
                {manage && (
                  <ActionForm action={toggleIntegrationAction}><input type="hidden" name="id" value={i.id} /><input type="hidden" name="healthy" value={String(!i.healthy)} /><Submit size="sm" variant="ghost">{i.healthy ? "Simulate outage" : "Restore"}</Submit></ActionForm>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-6"><Note>All adapters are mocks in Stage 1. No live MIHE system is connected. No automation may make final academic decisions, cancel enrolments or CoEs, approve payments, determine complaints or make clinical decisions.</Note></div>
        </div>
      )}
    </>
  );
}

function Connector() {
  return <span className="mx-auto block h-5 w-px bg-line-strong" aria-hidden />;
}

function Node({ icon: Icon, kind, title, detail, tone = "default", mono }: { icon: LucideIcon; kind: string; title: string; detail: string; tone?: "default" | "navy" | "approval"; mono?: boolean }) {
  return (
    <div className={cx("flex items-start gap-3 rounded-lg border bg-surface px-3.5 py-3 shadow-[0_1px_2px_rgb(16_39_64/0.05)]", tone === "approval" ? "border-warn/50" : "border-line")}>
      <span className={cx("grid size-7 shrink-0 place-items-center rounded-md", tone === "navy" ? "bg-navy text-white dark:bg-surface-3 dark:text-ink" : tone === "approval" ? "bg-warn-bg text-warn-ink" : "bg-surface-2 text-ink-2")} aria-hidden>
        <Icon className="size-3.5" />
      </span>
      <div className="min-w-0">
        <p className="text-[12px] text-ink-3">{kind}{tone === "approval" && " · human decision"}</p>
        <p className="text-[14px] font-medium text-ink">{title}</p>
        <p className={cx("mt-0.5 text-xs text-ink-3", mono && "font-mono")}>{detail}</p>
      </div>
    </div>
  );
}
