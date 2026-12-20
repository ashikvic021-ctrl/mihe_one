import "server-only";
import { rows } from "@/lib/db";
import { has, type SessionUser } from "@/lib/auth/session";

export type SearchHit = { kind: string; title: string; sub: string; href: string };

/** Universal search. Each source is included only if the user holds its permission. */
export async function search(user: SessionUser, q: string): Promise<SearchHit[]> {
  const term = q.trim();
  if (term.length < 2) return [];
  const like = `%${term}%`;
  const hits: SearchHit[] = [];
  if (has(user, "students.view")) {
    for (const s of await rows<{ id: string; full_name: string; code: string }>(
      `select s.id, s.full_name, p.code from students s join programmes p on p.id = s.programme_id where s.full_name ilike $1 or s.id ilike $1 order by s.full_name limit 6`, [like]))
      hits.push({ kind: "Student", title: s.full_name, sub: `${s.id} · ${s.code}`, href: `/students/${s.id}` });
  }
  if (has(user, "connect.view") || user.role === "student") {
    const sensitive = has(user, "connect.sensitive");
    const params: unknown[] = [like];
    let scope = sensitive ? "true" : "not sc.sensitive";
    if (user.role === "student") { params.push(user.student_id); scope = `c.student_id = $2`; }
    for (const c of await rows<{ id: string; number: string; subject: string; status: string }>(
      `select c.id, c.number, c.subject, c.status from cases c join service_categories sc on sc.id = c.category_id
        where (c.number ilike $1 or c.subject ilike $1) and ${scope} order by c.created_at desc limit 6`, params))
      hits.push({ kind: "Case", title: `${c.number} · ${c.subject}`, sub: c.status.replace("_", " "), href: `/connect/${c.id}` });
  }
  if (user.role !== "student") {
    for (const t of await rows<{ id: string; title: string; team: string | null }>(
      `select id, title, team from tasks where title ilike $1 and status in ('open','in_progress') and (assignee_id = $2 or $3) limit 5`, [like, user.id, has(user, "tasks.view_all")]))
      hits.push({ kind: "Task", title: t.title, sub: t.team ?? "", href: `/tasks?view=all` });
  }
  if (has(user, "governance.view")) {
    for (const o of await rows<{ id: string; title: string }>(`select id, title from obligations where title ilike $1 or id ilike $1 limit 4`, [like]))
      hits.push({ kind: "Obligation", title: o.title, sub: o.id, href: `/governance#${o.id}` });
    for (const r of await rows<{ id: string; title: string }>(`select id, title from risks where title ilike $1 or id ilike $1 limit 4`, [like]))
      hits.push({ kind: "Risk", title: r.title, sub: r.id, href: `/governance?tab=risks#${r.id}` });
  }
  if (has(user, "admissions.view")) {
    for (const a of await rows<{ id: string; applicant_name: string; stage: string }>(`select id, applicant_name, stage from applications where applicant_name ilike $1 or id ilike $1 limit 5`, [like]))
      hits.push({ kind: "Application", title: a.applicant_name, sub: `${a.id} · ${a.stage}`, href: `/admissions?q=${encodeURIComponent(a.id)}` });
  }
  if (has(user, "automate.view")) {
    for (const w of await rows<{ id: string; name: string }>(`select id, name from workflow_definitions where name ilike $1 or id ilike $1 limit 4`, [like]))
      hits.push({ kind: "Workflow", title: w.name, sub: w.id, href: `/automate?wf=${w.id}` });
  }
  return hits;
}
