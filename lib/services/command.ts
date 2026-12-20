import "server-only";
import { one, rows } from "@/lib/db";
import { aud, num, pct } from "@/lib/format";

export type Kpi = { key: string; label: string; value: string; sub: string; definition: string; source: string; href: string; tone?: "good" | "warn" | "bad"; ratio?: number };
export type Exception = { key: string; label: string; count: number; owner: string; next: string; href: string; severity: "high" | "medium" | "low" };

/** Executive Command Centre data. Every metric carries its definition and source. */
export async function getCommandCentre() {
  const refreshedAt = new Date().toISOString();
  const s = (await one<{
    active: number; at_risk: number; monitoring: number; apps_open: number; apps_enrolled_90: number; billed: string; paid: string; overdue_cents: string; overdue_n: number;
    cases_open: number; cases_breached: number; resolved_30: number; resolved_in_sla_30: number; capacity: number; enrolled_by_campus_max: number;
    approvals_pending: number; exec_total_30: number; exec_ok_30: number; exec_failed_open: number; tasks_overdue: number; obligations_30: number; work_orders: number; agencies_review: number;
  }>(`
    select
      (select count(*)::int from students where status = 'active') active,
      (select count(*)::int from students where status = 'active' and academic_standing = 'at_risk') at_risk,
      (select count(*)::int from students where status = 'active' and academic_standing = 'monitoring') monitoring,
      (select count(*)::int from applications where stage in ('received','documents','assessment','offer','accepted')) apps_open,
      (select count(*)::int from applications where stage = 'enrolled' and submitted_at > now() - interval '90 days') apps_enrolled_90,
      (select coalesce(sum(amount_cents),0)::text from invoices) billed,
      (select coalesce(sum(paid_cents),0)::text from invoices) paid,
      (select coalesce(sum(amount_cents - paid_cents),0)::text from invoices where due_on < current_date and paid_cents < amount_cents) overdue_cents,
      (select count(*)::int from invoices where due_on < current_date and paid_cents < amount_cents) overdue_n,
      (select count(*)::int from cases where status not in ('resolved','closed')) cases_open,
      (select count(*)::int from cases where status not in ('resolved','closed') and due_at < now()) cases_breached,
      (select count(*)::int from cases where resolved_at > now() - interval '30 days') resolved_30,
      (select count(*)::int from cases where resolved_at > now() - interval '30 days' and resolved_at <= due_at) resolved_in_sla_30,
      (select sum(approved_capacity)::int from campuses) capacity,
      (select max(n)::int from (select count(*) n from students where status='active' group by campus_id) x) enrolled_by_campus_max,
      (select count(*)::int from approvals where status = 'pending') approvals_pending,
      (select count(*)::int from workflow_executions where started_at > now() - interval '30 days' and status <> 'skipped') exec_total_30,
      (select count(*)::int from workflow_executions where started_at > now() - interval '30 days' and status in ('completed','waiting_approval')) exec_ok_30,
      (select count(*)::int from workflow_executions where status in ('failed','skipped')) exec_failed_open,
      (select count(*)::int from tasks where status in ('open','in_progress') and due_at < now()) tasks_overdue,
      (select count(*)::int from obligations where status <> 'complete' and due_on <= current_date + 30) obligations_30,
      (select count(*)::int from tasks where status in ('open','in_progress') and subject_type = 'asset') work_orders,
      (select count(*)::int from agencies where next_review <= current_date + 30 and status in ('approved','under_review')) agencies_review
  `))!;

  const billed = Number(s.billed), paid = Number(s.paid);
  const slaBase = s.resolved_30 + s.cases_open;
  const slaRate = slaBase ? ((s.resolved_in_sla_30 + s.cases_open - s.cases_breached) / slaBase) * 100 : 100;
  const autoRate = s.exec_total_30 ? (s.exec_ok_30 / s.exec_total_30) * 100 : 100;

  const kpis: Kpi[] = [
    { key: "students", label: "Active students", value: num(s.active), sub: `${s.at_risk} at risk · ${s.monitoring} monitoring`, definition: "Students with status Active. Risk bands are adviser-reviewed signals, not judgements.", source: "Student records (students)", href: "/students" },
    { key: "pipeline", label: "Applications in pipeline", value: num(s.apps_open), sub: `${s.apps_enrolled_90} enrolled in last 90 days`, definition: "Applications at Received, Documents, Assessment, Offer or Accepted.", source: "Admissions (applications)", href: "/admissions" },
    { key: "collections", label: "Fees collected (T3 2026)", value: aud(paid), sub: `${pct((paid / Math.max(billed, 1)) * 100)} of ${aud(billed)} billed`, definition: "Payments recorded against Trimester 3, 2026 tuition invoices. The accounting system remains the ledger of record.", source: "Student finance (invoices)", href: "/finance", tone: paid / billed > 0.85 ? "good" : "warn", ratio: (paid / Math.max(billed, 1)) * 100 },
    { key: "overdue", label: "Overdue fees", value: aud(Number(s.overdue_cents)), sub: `${s.overdue_n} invoices past due`, definition: "Unpaid balance on invoices past their due date.", source: "Student finance (invoices)", href: "/finance", tone: s.overdue_n > 0 ? "warn" : "good" },
    { key: "sla", label: "Service within SLA", value: pct(slaRate), sub: `${s.cases_open} open · ${s.cases_breached} past SLA`, definition: "Cases resolved in the last 30 days that met their SLA, plus open cases not yet past their SLA, as a share of both.", source: "MIHE Connect (cases)", href: "/connect", tone: slaRate >= 95 ? "good" : slaRate >= 80 ? "warn" : "bad", ratio: slaRate },
    { key: "automation", label: "Automation health (30 days)", value: pct(autoRate), sub: `${s.exec_failed_open} need attention`, definition: "Share of workflow executions in the last 30 days that completed or are correctly waiting for approval.", source: "MIHE Automate (workflow_executions)", href: "/automate", tone: s.exec_failed_open ? "warn" : "good" },
    { key: "capacity", label: "Campus capacity used", value: pct((s.active / Math.max(s.capacity, 1)) * 100, 0), sub: `${num(s.active)} of ${num(s.capacity)} approved places`, definition: "Active students against the sum of approved campus capacities.", source: "Organisation (campuses) + students", href: "/campus" },
    { key: "approvals", label: "Pending approvals", value: num(s.approvals_pending), sub: "Across all approval types", definition: "Approval requests waiting for an authorised decision.", source: "Shared approvals", href: "/approvals", tone: s.approvals_pending > 5 ? "warn" : undefined },
  ];

  const exceptions: Exception[] = [
    { key: "cases", label: "Service cases past SLA", count: s.cases_breached, owner: "Student Services", next: "Escalated to team leads", href: "/connect?view=breached", severity: "high" },
    { key: "automation", label: "Automations failed or paused", count: s.exec_failed_open, owner: "Systems Administrator", next: "Retry once the integration is healthy", href: "/automate", severity: "high" },
    { key: "approvals", label: "Approvals waiting for a decision", count: s.approvals_pending, owner: "Delegated approvers", next: "Decide in the approval inbox", href: "/approvals", severity: "medium" },
    { key: "tasks", label: "Overdue tasks", count: s.tasks_overdue, owner: "Task owners", next: "Reassign or complete", href: "/tasks?view=overdue", severity: "medium" },
    { key: "obligations", label: "Compliance deadlines within 30 days", count: s.obligations_30, owner: "Compliance & Quality", next: "Upload evidence", href: "/governance", severity: "high" },
    { key: "students", label: "Students flagged at risk", count: s.at_risk, owner: "Student Success", next: "Supportive outreach (human-reviewed)", href: "/students?standing=at_risk", severity: "medium" },
    { key: "work", label: "Open campus work orders", count: s.work_orders, owner: "IT & Facilities", next: "Repair and verify", href: "/campus", severity: "low" },
    { key: "agents", label: "Agency reviews due within 30 days", count: s.agencies_review, owner: "Compliance & Quality", next: "Schedule performance review", href: "/governance", severity: "low" },
  ];

  const funnel = await rows<{ stage: string; n: number }>(`select stage, count(*)::int n from applications group by stage`);
  const monthly = await rows<{ month: string; n: number }>(`
    select to_char(date_trunc('month', m), 'Mon') as month, coalesce(n, 0)::int n
      from generate_series(date_trunc('month', now()) - interval '5 months', date_trunc('month', now()), interval '1 month') m
      left join (select date_trunc('month', submitted_at) mm, count(*) n from applications where stage = 'enrolled' group by 1) a on a.mm = m
     order by m`);
  const teams = await rows<{ team: string; open: number; overdue: number; done_7: number }>(`
    select coalesce(team, 'Unassigned') team,
           count(*) filter (where status in ('open','in_progress'))::int open,
           count(*) filter (where status in ('open','in_progress') and due_at < now())::int overdue,
           count(*) filter (where status = 'done' and completed_at > now() - interval '7 days')::int done_7
      from tasks group by 1 order by open desc`);
  const recent = await rows<{ id: string; occurred_at: string; actor_label: string; action: string; subject_type: string | null; subject_id: string | null }>(
    `select id::text, occurred_at, actor_label, action, subject_type, subject_id from audit_log order by id desc limit 8`,
  );

  return { refreshedAt, kpis, exceptions, funnel, monthly, teams, recent, raw: s };
}

/** Plain-language briefing assembled from the same governed figures (MIHE Intelligence, level L1). */
export function briefing(cc: Awaited<ReturnType<typeof getCommandCentre>>) {
  const r = cc.raw;
  const lines = [
    `${num(r.active)} active students; ${r.at_risk} are flagged for adviser follow-up.`,
    `${r.apps_open} applications are moving through admissions.`,
    r.cases_breached ? `${r.cases_breached} service cases are past their SLA and should be prioritised.` : "No service cases are past their SLA.",
    r.exec_failed_open ? `${r.exec_failed_open} automation run${r.exec_failed_open === 1 ? " needs" : "s need"} attention in MIHE Automate.` : "All automations are healthy.",
    r.obligations_30 ? `${r.obligations_30} compliance obligations fall due within 30 days.` : "No compliance deadlines in the next 30 days.",
  ];
  return lines;
}
