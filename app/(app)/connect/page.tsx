import Link from "next/link";
import { Lock } from "lucide-react";
import { requirePermission, has } from "@/lib/auth/session";
import { categories, listCases } from "@/lib/services/connect";
import { PageHeader, Priority, Status, Tabs, cx } from "@/components/ui";
import { DataTable, type Row } from "@/components/data-table";
import { NewCaseForm } from "@/components/new-case-form";
import { relative, requestTime } from "@/lib/format";

export const metadata = { title: "Service desk" };
const VIEWS = ["open", "breached", "resolved", "all"] as const;

export default async function ConnectPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const user = await requirePermission("connect.view");
  const v = (await searchParams).view;
  const view = (VIEWS as readonly string[]).includes(v ?? "") ? (v as (typeof VIEWS)[number]) : "open";
  const [cases, cats] = await Promise.all([listCases(user, view), categories()]);
  const now = requestTime();
  const teams = [...new Set(cases.map((c) => c.assigned_team))].sort();

  const rows: Row[] = cases.map((c) => {
    const open = !["resolved", "closed"].includes(c.status);
    const breached = open && new Date(c.due_at).getTime() < now;
    const sla = open ? (breached ? `Overdue ${relative(c.due_at).replace(" ago", "")}` : `Due ${relative(c.due_at)}`) : "Met";
    return {
      id: c.id,
      tone: breached ? "bad" : undefined,
      text: { case: `${c.number} ${c.subject}`, student: c.student_name ?? "", category: c.category, team: c.assigned_team, sla, priority: c.priority, status: c.status, assignee: c.assignee_name ?? "" },
      sort: { sla: new Date(c.due_at).getTime(), priority: ["low", "normal", "high", "urgent"].indexOf(c.priority) },
      facets: { team: c.assigned_team, priority: c.priority },
      cells: {
        case: (
          <div className="min-w-0 max-w-md">
            <Link href={`/connect/${c.id}`} className="block truncate font-medium text-ink hover:text-teal-strong">{c.number} · {c.subject}</Link>
            <p className="flex items-center gap-1 truncate text-xs text-ink-3">{c.sensitive && <Lock className="size-3 text-warn-ink" aria-label="Confidential" />}{c.category}</p>
          </div>
        ),
        student: c.student_id ? <span className="whitespace-nowrap text-ink-2">{c.student_name}</span> : <span className="text-ink-4">General</span>,
        category: <span className="text-ink-2">{c.category}</span>,
        team: <span className="whitespace-nowrap text-ink-2">{c.assigned_team}</span>,
        assignee: <span className="text-ink-2">{c.assignee_name ?? "Unassigned"}</span>,
        sla: <span className={cx("whitespace-nowrap", breached ? "font-medium text-bad" : open ? "text-ink-2" : "text-ink-3")}>{sla}</span>,
        priority: <Priority value={c.priority} />,
        status: <Status status={c.status} />,
      },
    };
  });

  return (
    <>
      <PageHeader title="Service desk" meta={!has(user, "connect.sensitive") && <span className="inline-flex items-center gap-1.5"><Lock className="size-3.5" />Confidential categories are hidden for your role</span>} />
      <div className={cx("grid gap-6", has(user, "connect.manage") && "xl:grid-cols-[minmax(0,1fr)_320px]")}>
        <div className="min-w-0">
          <Tabs current={view} items={[{ key: "open", label: "Open", href: "/connect" }, { key: "breached", label: "Past SLA", href: "/connect?view=breached" }, { key: "resolved", label: "Resolved", href: "/connect?view=resolved" }, { key: "all", label: "All", href: "/connect?view=all" }]} />
          <DataTable id="cases" label="Service cases" rows={rows} exportName="service-cases" selectable search="Search cases"
            filters={[{ key: "team", label: "Team", options: teams.map((t) => ({ value: t, label: t })) }, { key: "priority", label: "Priority", options: ["urgent", "high", "normal", "low"].map((p) => ({ value: p, label: p[0].toUpperCase() + p.slice(1) })) }]}
            columns={[
              { key: "case", label: "Case", hideable: false },
              { key: "student", label: "Student" },
              { key: "category", label: "Category", defaultHidden: true },
              { key: "team", label: "Team" },
              { key: "assignee", label: "Assignee", defaultHidden: true },
              { key: "sla", label: "SLA" },
              { key: "priority", label: "Priority" },
              { key: "status", label: "Status" },
            ]} />
        </div>
        {has(user, "connect.manage") && (
          <aside id="log-case" className="scroll-mt-20 self-start rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)] p-5" aria-labelledby="h-log">
            <h2 id="h-log" className="text-[16px] font-semibold text-ink">Log a case</h2>
            <p className="mb-4 mt-0.5 text-[14px] text-ink-3">For phone, email or walk-in enquiries.</p>
            <NewCaseForm categories={cats.filter((c) => !c.sensitive || has(user, "connect.sensitive"))} staff />
          </aside>
        )}
      </div>
    </>
  );
}
