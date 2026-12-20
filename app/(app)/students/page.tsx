import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { listStudents } from "@/lib/services/records";
import { Button, PageHeader, Pagination, Status, control } from "@/components/ui";
import { DataTable, type Row } from "@/components/data-table";
import { Meter } from "@/components/charts";

export const metadata = { title: "Students" };

type SP = { q?: string; standing?: string; programme?: string; campus?: string; page?: string };

export default async function StudentsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requirePermission("students.view");
  const sp = await searchParams;
  const data = await listStudents({ q: sp.q, standing: sp.standing, programme: sp.programme, campus: sp.campus, page: Number(sp.page) || 1 });
  const keep = (extra: Record<string, string>) => `/students?${new URLSearchParams({ ...(sp.q && { q: sp.q }), ...(sp.standing && { standing: sp.standing }), ...(sp.programme && { programme: sp.programme }), ...(sp.campus && { campus: sp.campus }), ...extra })}`;
  const filtered = Boolean(sp.q || sp.standing || sp.programme || sp.campus);

  const rows: Row[] = data.list.map((s) => {
    const progress = Math.round((s.units_completed / s.total_units) * 100);
    return {
      id: s.id,
      tone: s.academic_standing === "at_risk" ? "bad" : undefined,
      text: { name: s.full_name, id: s.id, programme: s.programme, campus: s.campus, progress: `${s.units_completed}/${s.total_units}`, standing: s.academic_standing, status: s.status, adviser: s.adviser ?? "", email: s.email },
      sort: { progress },
      cells: {
        name: <Link href={`/students/${s.id}`} className="font-medium text-ink hover:text-teal-strong">{s.full_name}</Link>,
        id: <span className="font-mono text-xs text-ink-3">{s.id}</span>,
        programme: <span className="text-ink-2">{s.programme}</span>,
        campus: <span className="text-ink-2">{s.campus.replace(" campus", "")}</span>,
        progress: <span className="flex w-36 items-center gap-2.5"><Meter value={s.units_completed} max={s.total_units} label={`${s.full_name} course progress`} /><span className="w-10 shrink-0 text-right text-xs text-ink-3 tabular">{progress}%</span></span>,
        standing: <Status status={s.academic_standing} />,
        status: <Status status={s.status} />,
        adviser: <span className="text-ink-2">{s.adviser ?? "—"}</span>,
        email: <span className="text-ink-3">{s.email}</span>,
      },
    };
  });

  return (
    <>
      <PageHeader title="Students" meta={<span className="tabular">{data.total.toLocaleString("en-AU")} {filtered ? "matching records" : "student records"}</span>} />
      <form className="mb-3 flex flex-wrap items-center gap-2" aria-label="Filter students">
        <input name="q" defaultValue={sp.q} placeholder="Name, student ID or email" className={control({ width: "w-full sm:w-72" })} aria-label="Search students" />
        <select name="programme" defaultValue={sp.programme ?? ""} className={control({ width: "w-auto" })} aria-label="Programme"><option value="">All programmes</option>{["BIT", "BBUS", "MIT", "DBUS"].map((p) => <option key={p}>{p}</option>)}</select>
        <select name="campus" defaultValue={sp.campus ?? ""} className={control({ width: "w-auto" })} aria-label="Campus"><option value="">All campuses</option><option value="city">City</option><option value="preston">Preston</option></select>
        <select name="standing" defaultValue={sp.standing ?? ""} className={control({ width: "w-auto" })} aria-label="Academic standing"><option value="">Any standing</option><option value="satisfactory">Satisfactory</option><option value="monitoring">Monitoring</option><option value="at_risk">At risk</option></select>
        <Button variant="secondary">Apply</Button>
        {filtered && <Link href="/students" className="px-1 text-[13px] text-ink-3 hover:text-ink">Reset</Link>}
      </form>
      <DataTable id="students" label="Students" columns={[
        { key: "name", label: "Student", hideable: false },
        { key: "id", label: "Student ID" },
        { key: "programme", label: "Programme" },
        { key: "campus", label: "Campus" },
        { key: "progress", label: "Progress" },
        { key: "standing", label: "Standing" },
        { key: "status", label: "Status" },
        { key: "adviser", label: "Adviser", defaultHidden: true },
        { key: "email", label: "Email", defaultHidden: true },
      ]} rows={rows} search="Filter this page" selectable exportName="students" pageSize={25}
        footer={<Pagination page={data.page} pages={data.pages} total={data.total} noun="students" href={(n) => keep({ page: String(n) })} />} />
    </>
  );
}
