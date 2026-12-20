import Link from "next/link";
import { requirePermission } from "@/lib/auth/session";
import { listStudents } from "@/lib/services/records";
import { Card, PageHeader, StatusBadge, SyntheticNote, Table, inputClass } from "@/components/ui";

export const metadata = { title: "Student 360" };

export default async function StudentsPage({ searchParams }: { searchParams: Promise<{ q?: string; standing?: string; programme?: string; page?: string }> }) {
  await requirePermission("students.view");
  const sp = await searchParams;
  const data = await listStudents({ q: sp.q, standing: sp.standing, programme: sp.programme, page: Number(sp.page) || 1 });
  const qs = (page: number) => `/students?${new URLSearchParams({ ...(sp.q && { q: sp.q }), ...(sp.standing && { standing: sp.standing }), ...(sp.programme && { programme: sp.programme }), page: String(page) })}`;
  return (
    <>
      <PageHeader eyebrow="MIHE Academic" title="Student 360" description="One longitudinal record per student, from first enquiry to graduation. What you can see on each record depends on your role." actions={<SyntheticNote />} />
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="Name, student ID or email" className={`${inputClass} max-w-xs`} aria-label="Search students" />
        <select name="programme" defaultValue={sp.programme ?? ""} className={`${inputClass} w-auto`} aria-label="Programme"><option value="">All programmes</option>{["BIT", "BBUS", "MIT", "DBUS"].map((p) => <option key={p}>{p}</option>)}</select>
        <select name="standing" defaultValue={sp.standing ?? ""} className={`${inputClass} w-auto`} aria-label="Academic standing"><option value="">Any standing</option><option value="satisfactory">Satisfactory</option><option value="monitoring">Monitoring</option><option value="at_risk">At risk</option></select>
        <button className="h-9 rounded-lg bg-navy px-3.5 text-sm font-medium text-white dark:bg-teal dark:text-navy">Filter</button>
      </form>
      <Card>
        <Table>
          <thead><tr><th>Student</th><th>Programme</th><th>Campus</th><th>Progress</th><th>Standing</th><th>Status</th></tr></thead>
          <tbody>
            {data.list.map((s) => (
              <tr key={s.id}>
                <td><Link href={`/students/${s.id}`} className="font-medium text-ink hover:text-teal">{s.full_name}</Link><p className="text-xs text-ink-3">{s.id}</p></td>
                <td className="text-xs text-ink-2">{s.programme}</td>
                <td className="text-xs text-ink-2">{s.campus}</td>
                <td className="w-40"><div className="flex items-center gap-2"><span className="h-1.5 flex-1 rounded-full bg-surface-2"><span className="block h-full rounded-full bg-teal" style={{ width: `${(s.units_completed / s.total_units) * 100}%` }} /></span><span className="text-xs text-ink-3 tabular">{s.units_completed}/{s.total_units}</span></div></td>
                <td><StatusBadge status={s.academic_standing} /></td>
                <td><StatusBadge status={s.status} /></td>
              </tr>
            ))}
          </tbody>
        </Table>
        <div className="flex items-center justify-between border-t border-line px-5 py-3 text-xs text-ink-3">
          <span>{data.total} students · page {data.page} of {data.pages}</span>
          <span className="flex gap-3">{data.page > 1 && <Link className="text-teal" href={qs(data.page - 1)}>Previous</Link>}{data.page < data.pages && <Link className="text-teal" href={qs(data.page + 1)}>Next</Link>}</span>
        </div>
      </Card>
    </>
  );
}
