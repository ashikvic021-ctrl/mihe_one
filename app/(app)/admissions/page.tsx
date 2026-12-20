import { requirePermission, has } from "@/lib/auth/session";
import { admissionsPipeline } from "@/lib/services/records";
import { Badge, Card, PageHeader, SyntheticNote } from "@/components/ui";
import { ActionForm, Submit } from "@/components/action-form";
import { confirmEnrolmentAction } from "@/app/actions";
import { day, humanize } from "@/lib/format";

export const metadata = { title: "Admissions" };
const STAGES = ["received", "documents", "assessment", "offer", "accepted", "enrolled"] as const;

export default async function AdmissionsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requirePermission("admissions.view");
  const { q } = await searchParams;
  const apps = (await admissionsPipeline()).filter((a) => !q || a.id === q || a.applicant_name.toLowerCase().includes(q.toLowerCase()));
  const manage = has(user, "admissions.manage");
  return (
    <>
      <PageHeader eyebrow="MIHE Growth" title="Admissions pipeline" description="Applications by stage. Confirming an accepted offer publishes enrolment.confirmed, which starts onboarding automatically. Assessment, offers and documents arrive in Release 2."
        actions={<SyntheticNote />} />
      <div className="flex gap-4 overflow-x-auto pb-4">
        {STAGES.map((stage) => {
          const list = apps.filter((a) => a.stage === stage);
          return (
            <section key={stage} className="w-72 shrink-0" aria-label={humanize(stage)}>
              <h2 className="mb-2 flex items-center justify-between px-1 text-xs font-semibold uppercase tracking-wider text-ink-3">{humanize(stage)}<span className="rounded bg-surface-2 px-1.5 tabular">{list.length}</span></h2>
              <div className="space-y-2">
                {list.slice(0, stage === "enrolled" ? 8 : 30).map((a) => (
                  <Card key={a.id} className="p-3">
                    <p className="text-sm font-medium text-ink">{a.applicant_name}</p>
                    <p className="text-xs text-ink-3">{a.id} · {a.programme} · {day(a.submitted_at)}</p>
                    <p className="mt-1 text-xs text-ink-2">{a.agency ? <Badge>{a.agency}</Badge> : "Direct"}</p>
                    {stage === "accepted" && manage && (
                      <ActionForm action={confirmEnrolmentAction} className="mt-2"><input type="hidden" name="id" value={a.id} /><Submit size="sm" variant="accent">Confirm enrolment</Submit></ActionForm>
                    )}
                  </Card>
                ))}
                {stage === "enrolled" && list.length > 8 && <p className="px-1 text-xs text-ink-3">+ {list.length - 8} more</p>}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
