import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { listApprovals } from "@/lib/services/work";
import { Badge, Card, Empty, PageHeader, StatusBadge, Tabs, inputClass } from "@/components/ui";
import { ActionForm, Submit } from "@/components/action-form";
import { decideApprovalAction } from "@/app/actions";
import { aud, relative, humanize } from "@/lib/format";
import { PERMISSIONS } from "@/lib/auth/permissions";

export const metadata = { title: "Approvals" };

export default async function ApprovalsPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const user = await requireUser();
  if (user.role === "student") redirect("/me");
  const view = (await searchParams).view === "decided" ? "decided" : "pending";
  const list = await listApprovals(user, view);
  return (
    <>
      <PageHeader eyebrow="Workspace" title="Approval inbox" description="Every approval in MIHE ONE lands here: refunds, procurement, agency approvals. The person who raised a request can never approve it (maker-checker)." />
      <Tabs current={view} items={[{ key: "pending", label: "Waiting", href: "/approvals" }, { key: "decided", label: "Decided", href: "/approvals?view=decided" }]} />
      {list.length === 0 ? <Card><Empty title={view === "pending" ? "No approvals waiting for you" : "No decisions yet"} /></Card> : (
        <div className="space-y-3">
          {list.map((a) => {
            const own = a.requested_by === user.id;
            const canDecide = user.permissions.includes(a.required_permission) && !own && a.status === "pending";
            return (
              <Card key={a.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="navy">{humanize(a.kind)}</Badge>
                      <StatusBadge status={a.status} />
                      {a.amount_cents && <span className="text-sm font-semibold text-ink tabular">{aud(Number(a.amount_cents))}</span>}
                    </div>
                    <h3 className="mt-2 font-medium text-ink">{a.title}</h3>
                    {a.detail && <p className="mt-1 text-sm text-ink-3">{a.detail}</p>}
                    <p className="mt-2 text-xs text-ink-3">Requested by {a.requester_name} · {relative(a.created_at)} · Needs: {PERMISSIONS[a.required_permission] ?? a.required_permission}</p>
                    {a.decided_at && <p className="mt-1 text-xs text-ink-2">{humanize(a.status)} by {a.decider_name} {relative(a.decided_at)}{a.decision_note ? ` — “${a.decision_note}”` : ""}</p>}
                  </div>
                  {a.status === "pending" && (canDecide ? (
                    <ActionForm action={decideApprovalAction} className="w-full max-w-sm space-y-2">
                      <input type="hidden" name="id" value={a.id} />
                      <input name="note" placeholder="Note (required to reject)" className={inputClass} aria-label="Decision note" />
                      <div className="flex gap-2">
                        <Submit variant="accent" name="decision" value="approved">Approve</Submit>
                        <Submit variant="danger" name="decision" value="rejected">Reject</Submit>
                      </div>
                    </ActionForm>
                  ) : (
                    <p className="max-w-xs text-xs text-ink-3">{own ? "You raised this request, so another authorised person must decide it." : "Waiting for an authorised approver."}</p>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
