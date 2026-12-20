"use client";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, Lock, Pencil, ShieldAlert } from "lucide-react";
import { usePortal } from "@/components/my/portal-context";
import { PageHeader, StatusChip } from "@/components/my/kit";
import { Button, Input } from "@/components/my/ui";
import { cn } from "@/lib/my/utils";
import { VISA_REMINDER_DAYS } from "@/lib/my/config";
import { daysUntil, fmtDate } from "@/lib/my/format";
import type { ProfilePatch } from "@/components/my/portal-context";

const SECTIONS = [
  { key: "summary", label: "Summary" }, { key: "contacts", label: "Contacts" }, { key: "education", label: "Education background" }, { key: "visa", label: "Visa" },
  { key: "holds", label: "Holds" }, { key: "communications", label: "Communications" }, { key: "policies", label: "Policies" },
];

function Row({ label, value, editable, onSave, readOnlyNote }: { label: string; value: string; editable?: boolean; onSave?: (v: string) => void; readOnlyNote?: string }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  return (
    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border py-2.5 last:border-0">
      <div className="min-w-0">
        <p className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
        {editing ? <Input value={draft} onChange={(e) => setDraft(e.target.value)} className="mt-1 h-8 w-[240px]" aria-label={label} /> : <p className="text-[13.5px] text-foreground">{value || "—"}</p>}
        {readOnlyNote && <p className="text-[11.5px] text-muted-foreground">{readOnlyNote}</p>}
      </div>
      {editable && (
        <div className="flex gap-1">
          {editing ? (
            <>
              <Button size="sm" variant="ghost" onClick={() => { onSave?.(draft); setEditing(false); }}><Check aria-hidden="true" /> Save</Button>
              <Button size="sm" variant="ghost" onClick={() => { setDraft(value); setEditing(false); }}>Cancel</Button>
            </>
          ) : (
            <Button size="sm" variant="ghost" onClick={() => { setDraft(value); setEditing(true); }} aria-label={`Edit ${label}`}><Pencil aria-hidden="true" /> Edit</Button>
          )}
        </div>
      )}
    </div>
  );
}

export default function DetailsPage() {
  const { data, actions } = usePortal();
  const params = useSearchParams();
  const student = data.student;
  const initial = SECTIONS.some((s) => s.key === params.get("section")) ? (params.get("section") as string) : "summary";
  const [section, setSection] = useState(initial);
  const visaDays = daysUntil(student.visa_expiry) ?? 0;
  const save = (patch: ProfilePatch) => actions.updateStudent(patch);
  const activeHolds = data.holds.filter((h) => h.status !== "cleared");
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="My records" title="My details" description="Your identity, contacts and agreements. Identity fields are read-only — ask Student HQ to change them." />
      <div className="grid gap-5 lg:grid-cols-[220px_1fr]">
        <nav aria-label="Detail sections" className="lg:sticky lg:top-20 lg:self-start">
          <ul className="flex gap-1 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
            {SECTIONS.map((s) => (
              <li key={s.key}>
                <button type="button" onClick={() => setSection(s.key)} aria-current={section === s.key ? "true" : undefined}
                  className={cn("w-full whitespace-nowrap rounded-lg px-3 py-2 text-left text-[13px] font-medium transition-colors", section === s.key ? "bg-brand text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                  {s.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
          {section === "summary" && (
            <>
              <h2 className="mb-3 font-heading text-[16px] font-semibold text-foreground">Summary</h2>
              <Row label="Full name" value={student.full_name} readOnlyNote="Read-only — contact Student HQ to change your name" />
              <Row label="Student ID" value={student.student_id} />
              <Row label="Preferred name" value={student.preferred_name} editable onSave={(v) => save({ preferred_name: v })} />
              <Row label="Course" value={`${student.course_code} · ${student.course_title}`} />
              <Row label="Campus" value={student.campus} />
              <Row label="Date of birth" value={fmtDate(student.date_of_birth)} />
              <Row label="Study period" value={`${student.period}, week ${student.week} of ${student.weeks_total}`} />
            </>
          )}
          {section === "contacts" && (
            <>
              <h2 className="mb-3 font-heading text-[16px] font-semibold text-foreground">Contacts</h2>
              <Row label="Address" value={student.address} editable onSave={(v) => save({ address: v })} />
              <Row label="Student email" value={student.email} readOnlyNote="Preferred contact for MIHE" />
              <Row label="Mobile" value={student.mobile} editable onSave={(v) => save({ mobile: v })} />
              <Row label="Emergency contact" value={student.emergency_name} editable onSave={(v) => save({ emergency_name: v })} readOnlyNote={student.emergency_relation} />
              <Row label="Emergency phone" value={student.emergency_phone} editable onSave={(v) => save({ emergency_phone: v })} />
              {data.tasks.some((t) => t.action_kind === "confirm_details" && t.status !== "completed") && (
                <div className="mt-3 rounded-xl bg-warn-soft p-3 text-[13px] text-foreground">
                  <p>Registry needs you to check these details before census.</p>
                  <Button size="sm" className="mt-2" onClick={actions.confirmDetails}><Check aria-hidden="true" /> Confirm these details are correct</Button>
                </div>
              )}
              <p className="mt-3 text-[12px] text-muted-foreground">All contact details in this portal are synthetic demo values.</p>
            </>
          )}
          {section === "education" && (
            <>
              <h2 className="mb-3 font-heading text-[16px] font-semibold text-foreground">Education background</h2>
              <ul className="space-y-3">
                {[
                  { title: "Victorian Certificate of Education", org: "Synthetic Secondary College", year: "2021" },
                  { title: "Diploma of Information Technology", org: "Synthetic Institute", year: "2022", note: "Credit granted for 4 units" },
                ].map((item) => (
                  <li key={item.title} className="rounded-xl border border-border p-3">
                    <p className="text-[13.5px] font-medium text-foreground">{item.title}</p>
                    <p className="text-[12.5px] text-muted-foreground">{item.org} · completed {item.year}</p>
                    {item.note && <StatusChip tone="info" className="mt-1.5">{item.note}</StatusChip>}
                  </li>
                ))}
              </ul>
            </>
          )}
          {section === "visa" && (
            <>
              <h2 className="mb-3 font-heading text-[16px] font-semibold text-foreground">Visa</h2>
              {student.international ? (
                <>
                  <Row label="Visa type" value={student.visa_type} />
                  <Row label="Expiry" value={fmtDate(student.visa_expiry)} />
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <StatusChip tone={visaDays <= VISA_REMINDER_DAYS ? "warn" : "good"}>{visaDays} days remaining</StatusChip>
                    <span className="text-[12.5px] text-muted-foreground">A reminder appears {VISA_REMINDER_DAYS} days before expiry.</span>
                  </div>
                  <p className="mt-3 text-[12.5px] text-muted-foreground">Keep your visa current — it is a condition of enrolment. International student support can help.</p>
                </>
              ) : (
                <p className="text-[13.5px] text-muted-foreground">You are a domestic student, so there is no visa on your record.</p>
              )}
            </>
          )}
          {section === "holds" && (
            <>
              <h2 className="mb-3 font-heading text-[16px] font-semibold text-foreground">Holds</h2>
              {activeHolds.length === 0 ? (
                <p className="text-[13.5px] text-muted-foreground">No active holds on your account.</p>
              ) : (
                <ul className="space-y-3">
                  {activeHolds.map((h) => (
                    <li key={h.id} className="rounded-xl border border-danger/30 bg-danger-soft p-3">
                      <p className="flex items-center gap-2 font-semibold text-danger"><ShieldAlert aria-hidden="true" className="h-4 w-4" /> {h.title}</p>
                      <p className="mt-1 text-[13px] text-danger">Blocks: {h.blocks}</p>
                      <p className="mt-1 text-[12.5px] text-danger/90">{h.detail}</p>
                      <Button asChild size="sm" variant="outline" className="mt-2 border-danger/40 text-danger"><Link href="/me/fees">Go to fees</Link></Button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
          {section === "communications" && (
            <>
              <h2 className="mb-3 font-heading text-[16px] font-semibold text-foreground">Communications</h2>
              <p className="mb-3 text-[13px] text-muted-foreground">Documents issued to you by MIHE.</p>
              <ul className="divide-y divide-border">
                {data.documents.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center gap-2 py-2.5 first:pt-0 last:pb-0">
                    <span className="min-w-0 flex-1 text-[13.5px] text-foreground">{d.title}</span>
                    <span className="text-[12.5px] text-muted-foreground">{fmtDate(d.issued)}</span>
                    <StatusChip tone={d.official ? "good" : "neutral"}>{d.official ? "Official" : "Unofficial"}</StatusChip>
                  </li>
                ))}
              </ul>
              <Button asChild variant="outline" size="sm" className="mt-3"><Link href="/me/documents">Open documents</Link></Button>
            </>
          )}
          {section === "policies" && (
            <>
              <h2 className="mb-3 font-heading text-[16px] font-semibold text-foreground">Policies and agreements</h2>
              <div className={cn("rounded-xl border p-3", student.agreement_accepted ? "border-good/30 bg-good-soft" : "border-warn/30 bg-warn-soft")}>
                <p className={cn("text-[13.5px] font-semibold", student.agreement_accepted ? "text-good" : "text-warn")}>Student Agreement · version 4</p>
                <p className={cn("mt-1 text-[12.5px]", student.agreement_accepted ? "text-good" : "text-warn")}>
                  {student.agreement_accepted ? "You have accepted the current version." : "The agreement has been updated. Accept the new version before you can enrol for the next study period."}
                </p>
                {student.agreement_accepted ? (
                  <StatusChip tone="good" className="mt-2" icon={Check}>Accepted</StatusChip>
                ) : (
                  <Button size="sm" className="mt-2" onClick={actions.acceptAgreement}>Accept new version</Button>
                )}
              </div>
              <ul className="mt-3 space-y-2">
                {[{ name: "Privacy collection notice", version: "v3" }, { name: "Assessment policy", version: "v2" }, { name: "Acceptable use of IT", version: "v5" }].map((p) => (
                  <li key={p.name} className="flex items-center justify-between gap-2 border-b border-border py-2 last:border-0">
                    <span className="text-[13.5px] text-foreground">{p.name} <span className="text-[12px] text-muted-foreground">{p.version}</span></span>
                    <StatusChip tone="good" icon={Lock}>Accepted</StatusChip>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
