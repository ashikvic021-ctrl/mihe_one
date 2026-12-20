import { Columns3, Rows3, Search } from "lucide-react";
import { requirePermission, has } from "@/lib/auth/session";
import { admissionsPipeline } from "@/lib/services/records";
import { Button, PageHeader, Segmented, Status, cx, control } from "@/components/ui";
import { DataTable, type Row } from "@/components/data-table";
import { ActionForm, Submit } from "@/components/action-form";
import { confirmEnrolmentAction } from "@/app/actions";
import { day, humanize, relative, requestTime } from "@/lib/format";

export const metadata = { title: "Admissions" };
const STAGES = ["received", "documents", "assessment", "offer", "accepted", "enrolled"] as const;
/** What has to happen for an application to leave each stage. */
const NEXT: Record<string, string> = {
  received: "Check completeness", documents: "Verify documents", assessment: "Assess eligibility", offer: "Await acceptance", accepted: "Confirm enrolment", enrolled: "Onboarding running",
};
const AGE_WARN_DAYS = 14;

export default async function AdmissionsPage({ searchParams }: { searchParams: Promise<{ q?: string; view?: string }> }) {
  const user = await requirePermission("admissions.view");
  const { q, view: v } = await searchParams;
  const view = v === "table" ? "table" : "board";
  const all = await admissionsPipeline();
  const apps = all.filter((a) => !q || a.id === q || a.applicant_name.toLowerCase().includes(q.toLowerCase()));
  const manage = has(user, "admissions.manage");
  const now = requestTime();
  const ageDays = (iso: string) => Math.floor((now - new Date(iso).getTime()) / 86_400_000);
  const qs = (extra: Record<string, string>) => `/admissions?${new URLSearchParams({ ...(q && { q }), ...extra })}`;
  const confirm = (id: string) => (
    <ActionForm action={confirmEnrolmentAction}><input type="hidden" name="id" value={id} /><Submit size="sm" variant="secondary">Confirm enrolment</Submit></ActionForm>
  );

  return (
    <>
      <PageHeader title="Admissions" meta={<span className="tabular">{apps.filter((a) => a.stage !== "enrolled").length} applications in progress · {apps.filter((a) => a.stage === "enrolled").length} enrolled</span>}
        actions={<>
          <form className="flex gap-2" action="/admissions">
            {view === "table" && <input type="hidden" name="view" value="table" />}
            <input name="q" defaultValue={q} placeholder="Applicant or application ID" className={control({ width: "w-44 sm:w-56" })} aria-label="Search applications" />
            <Button variant="secondary" aria-label="Search"><Search /></Button>
          </form>
          <Segmented label="Layout" current={view} items={[{ key: "board", label: <><Columns3 /> Board</>, href: qs({}) }, { key: "table", label: <><Rows3 /> Table</>, href: qs({ view: "table" }) }]} />
        </>} />

      {view === "board" ? (
        <div className="relative -mx-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="grid min-w-[1040px] grid-cols-6 gap-3">
            {STAGES.map((stage) => {
              const list = apps.filter((a) => a.stage === stage);
              const limit = stage === "enrolled" ? 8 : 40;
              return (
                <section key={stage} aria-label={humanize(stage)} className="flex min-w-0 flex-col rounded-lg bg-surface-2/70 dark:bg-surface/60">
                  <h2 className="flex items-center gap-2 px-3 pb-2 pt-3 text-[13px] font-medium text-ink">
                    {humanize(stage)}<span className="text-xs font-normal text-ink-3 tabular">{list.length}</span>
                  </h2>
                  <p className="px-3 pb-2 text-[11.5px] text-ink-3">Next: {NEXT[stage]}</p>
                  <ul className="stagger flex-1 space-y-1.5 px-1.5 pb-1.5">
                    {list.slice(0, limit).map((a) => {
                      const age = ageDays(a.submitted_at);
                      const stale = stage !== "enrolled" && age > AGE_WARN_DAYS;
                      return (
                        <li key={a.id} className="lift rounded-md border border-line bg-surface px-3 py-2.5 shadow-[0_1px_0_rgb(16_39_64/0.03)]">
                          <p className="truncate text-[13px] font-medium text-ink">{a.applicant_name}</p>
                          <p className="mt-0.5 flex items-center justify-between gap-2 text-xs text-ink-3">
                            <span className="truncate">{a.programme} · {a.agency ?? "Direct"}</span>
                            <span className={cx("shrink-0 tabular", stale && "font-medium text-warn-ink")} title={`${age} days since submission (${day(a.submitted_at)})`}><span className="sr-only">Submitted </span>{age}d<span className="sr-only"> ago</span></span>
                          </p>
                          {stage === "accepted" && manage && <div className="mt-2">{confirm(a.id)}</div>}
                        </li>
                      );
                    })}
                    {list.length === 0 && <li className="px-2 py-3 text-xs text-ink-4">None</li>}
                  </ul>
                  {list.length > limit && <p className="px-3 pb-3 text-xs text-ink-3"><a href={qs({ view: "table" })} className="hover:text-ink">+ {list.length - limit} more in table view</a></p>}
                </section>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-ink-3">Days since submission; amber after {AGE_WARN_DAYS} days. Confirming an accepted offer starts onboarding automatically. Assessment, offers and documents move here in Release 2.</p>
        </div>
      ) : (
        <DataTable id="applications" label="Applications" exportName="applications" selectable
          filters={[{ key: "stage", label: "Stage", options: STAGES.map((s) => ({ value: s, label: humanize(s) })) }, { key: "programme", label: "Programme", options: [...new Set(apps.map((a) => a.programme))].sort().map((p) => ({ value: p, label: p })) }]}
          columns={[
            { key: "applicant", label: "Applicant", hideable: false },
            { key: "id", label: "Application" },
            { key: "programme", label: "Programme" },
            { key: "agency", label: "Source" },
            { key: "stage", label: "Stage" },
            { key: "next", label: "Next action" },
            { key: "submitted", label: "Submitted", align: "right" },
            ...(manage ? [{ key: "action", label: "", sortable: false, hideable: false }] : []),
          ]}
          rows={apps.map((a): Row => ({
            id: a.id,
            text: { applicant: a.applicant_name, id: a.id, programme: a.programme, agency: a.agency ?? "Direct", stage: humanize(a.stage), next: NEXT[a.stage], submitted: day(a.submitted_at) },
            sort: { submitted: new Date(a.submitted_at).getTime(), stage: STAGES.indexOf(a.stage as (typeof STAGES)[number]) },
            facets: { stage: a.stage, programme: a.programme },
            cells: {
              applicant: <span className="font-medium text-ink">{a.applicant_name}</span>,
              id: <span className="font-mono text-xs text-ink-3">{a.id}</span>,
              programme: <span className="text-ink-2">{a.programme}</span>,
              agency: <span className="text-ink-2">{a.agency ?? "Direct"}</span>,
              stage: <Status status={a.stage} tone={a.stage === "enrolled" ? "good" : a.stage === "accepted" ? "info" : "neutral"} label={humanize(a.stage)} />,
              next: <span className="text-ink-2">{NEXT[a.stage]}</span>,
              submitted: <span className="text-ink-3" title={day(a.submitted_at)}>{relative(a.submitted_at)}</span>,
              action: a.stage === "accepted" && manage ? confirm(a.id) : null,
            },
          }))} />
      )}
    </>
  );
}
