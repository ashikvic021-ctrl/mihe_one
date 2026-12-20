import Link from "next/link";
import { requirePermission, has } from "@/lib/auth/session";
import { categories, listCases } from "@/lib/services/connect";
import { Badge, Card, CardHeader, Empty, PageHeader, StatusBadge, Table, Tabs, cx } from "@/components/ui";
import { NewCaseForm } from "@/components/new-case-form";
import { relative } from "@/lib/format";

export const metadata = { title: "MIHE Connect" };
const VIEWS = ["open", "breached", "resolved", "all"] as const;

export default async function ConnectPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const user = await requirePermission("connect.view");
  const v = (await searchParams).view;
  const view = (VIEWS as readonly string[]).includes(v ?? "") ? (v as (typeof VIEWS)[number]) : "open";
  const [cases, cats] = await Promise.all([listCases(user, view), categories()]);
  return (
    <>
      <PageHeader eyebrow="MIHE Connect" title="Student service desk" description="One front door for every student request. Cases are routed by category to the owning team with an SLA, and students can follow progress in My MIHE."
        actions={!has(user, "connect.sensitive") ? <Badge>Confidential categories hidden for your role</Badge> : undefined} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          <Tabs current={view} items={[{ key: "open", label: "Open", href: "/connect" }, { key: "breached", label: "Past SLA", href: "/connect?view=breached" }, { key: "resolved", label: "Resolved", href: "/connect?view=resolved" }, { key: "all", label: "All", href: "/connect?view=all" }]} />
          <Card>
            {cases.length === 0 ? <Empty title="No cases in this view" /> : (
              <Table>
                <thead><tr><th>Case</th><th>Student</th><th>Team</th><th>SLA</th><th>Priority</th><th>Status</th></tr></thead>
                <tbody>
                  {cases.map((c) => {
                    const open = !["resolved", "closed"].includes(c.status);
                    const breached = open && new Date(c.due_at) < new Date();
                    return (
                      <tr key={c.id}>
                        <td><Link href={`/connect/${c.id}`} className="font-medium text-ink hover:text-teal">{c.number} · {c.subject}</Link><p className="text-xs text-ink-3">{c.category}{c.sensitive && " · confidential"}</p></td>
                        <td className="text-xs text-ink-2">{c.student_name ?? "—"}</td>
                        <td className="text-xs text-ink-2">{c.assigned_team}</td>
                        <td className={cx("whitespace-nowrap text-xs", breached ? "font-medium text-bad" : "text-ink-2")}>{open ? (breached ? `Overdue ${relative(c.due_at).replace(" ago", "")}` : `Due ${relative(c.due_at)}`) : "Met" }</td>
                        <td><StatusBadge status={c.priority} /></td>
                        <td><StatusBadge status={c.status} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            )}
          </Card>
        </div>
        {has(user, "connect.manage") && (
          <Card className="h-fit"><CardHeader title="Log a case" description="For phone, email or walk-in enquiries" /><NewCaseForm categories={cats.filter((c) => !c.sensitive || has(user, "connect.sensitive"))} staff /></Card>
        )}
      </div>
    </>
  );
}
