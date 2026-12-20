import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { listApprovals } from "@/lib/services/work";
import { Empty, PageHeader, Status, Tabs, inputClass, initials, cx } from "@/components/ui";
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
      <PageHeader title="Approvals" meta={<span>Refunds, procurement and agency approvals. Whoever raises a request can never approve it.</span>} />
      <Tabs current={view} items={[{ key: "pending", label: "Waiting", href: "/approvals", count: view === "pending" ? list.length : undefined }, { key: "decided", label: "Decided", href: "/approvals?view=decided" }]} />
      {list.length === 0 ? <Empty title={view === "pending" ? "No approvals waiting for you" : "No decisions yet"}>{view === "pending" ? "New requests that need your authority will appear here." : undefined}</Empty> : (
        <div className="stagger divide-y divide-line rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)] px-5">
          {list.map((a) => {
            const own = a.requested_by === user.id;
            const canDecide = user.permissions.includes(a.required_permission) && !own && a.status === "pending";
            return (
              <section key={a.id} aria-label={a.title} className="grid gap-x-8 gap-y-4 py-5 lg:grid-cols-[minmax(0,1fr)_360px]">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
                    <span className="font-medium uppercase tracking-[0.06em] text-ink-2">{humanize(a.kind)}</span>
                    <Status status={a.status} className="text-xs" />
                    <span>{relative(a.created_at)}</span>
                  </p>
                  <h2 className="mt-1.5 flex flex-wrap items-baseline gap-x-3 text-[16px] font-medium text-ink">
                    {a.title}
                    {a.amount_cents && <span className="text-[16px] font-semibold tabular">{aud(Number(a.amount_cents))}</span>}
                  </h2>
                  {a.detail && <p className="mt-1 max-w-2xl text-[14px] text-ink-2">{a.detail}</p>}
                  <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-3">
                    <span className="inline-flex items-center gap-1.5"><span className="grid size-5 place-items-center rounded-full bg-surface-3 text-[10px] font-semibold text-ink-2" aria-hidden>{initials(a.requester_name ?? "?")}</span>Requested by {a.requester_name}</span>
                    <span>Needs: {PERMISSIONS[a.required_permission as keyof typeof PERMISSIONS] ?? a.required_permission}</span>
                  </p>
                  {a.decided_at && <p className="mt-2 text-xs text-ink-2">{humanize(a.status)} by {a.decider_name} {relative(a.decided_at)}{a.decision_note ? ` · “${a.decision_note}”` : ""}</p>}
                </div>
                {a.status === "pending" && (canDecide ? (
                  <ActionForm action={decideApprovalAction} className="space-y-2 self-start rounded-lg border border-line bg-surface p-3">
                    <input type="hidden" name="id" value={a.id} />
                    <label htmlFor={`note-${a.id}`} className="sr-only">Decision note</label>
                    <input id={`note-${a.id}`} name="note" placeholder="Note (required to reject)" className={inputClass} aria-label="Decision note" />
                    <div className="flex gap-2">
                      <Submit variant="primary" name="decision" value="approved" className="flex-1">Approve</Submit>
                      <Submit variant="danger" name="decision" value="rejected" className="flex-1">Reject</Submit>
                    </div>
                  </ActionForm>
                ) : (
                  <p className={cx("self-start rounded-md bg-surface-2 px-3 py-2 text-xs text-ink-3")}>{own ? "You raised this request, so another authorised person must decide it." : "Waiting for an authorised approver."}</p>
                ))}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
