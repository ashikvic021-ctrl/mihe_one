import "server-only";
import { rows } from "@/lib/db";
import { has, type SessionUser } from "@/lib/auth/session";
import type { Permission } from "@/lib/auth/permissions";
import { briefing, getCommandCentre } from "@/lib/services/command";
import { day } from "@/lib/format";

/**
 * MIHE Intelligence, Stage 1 (automation level L1: read and explain).
 * Questions are matched to governed, permission-checked queries. Every answer cites its source.
 * No language model is connected yet: the provider-independent AI gateway arrives in Release 5 and
 * will call these same functions as its only tools, so it can never see more than the asker can.
 */
export type Answer = { title: string; lines: string[]; source: string; href?: string } | { title: string; lines: string[]; source: null; unknown: true };

type Intent = { keys: RegExp; permission: Permission | "staff"; example: string; run: (u: SessionUser) => Promise<Exclude<Answer, { unknown: true }>> };

const INTENTS: Intent[] = [
  {
    keys: /(overdue|late|breach|sla).*(request|case|ticket)|(request|case|ticket).*(overdue|late|breach|sla)/i, permission: "connect.view", example: "Which student requests are overdue?",
    run: async (u) => {
      const list = await rows<{ number: string; subject: string; assigned_team: string }>(
        `select c.number, c.subject, c.assigned_team from cases c join service_categories sc on sc.id = c.category_id
          where c.status not in ('resolved','closed') and c.due_at < now() ${has(u, "connect.sensitive") ? "" : "and not sc.sensitive"} order by c.due_at limit 10`);
      return { title: `${list.length} request${list.length === 1 ? " is" : "s are"} past SLA`, lines: list.map((c) => `${c.number} · ${c.subject} (${c.assigned_team})`), source: "MIHE Connect cases", href: "/connect?view=breached" };
    },
  },
  {
    keys: /(application|applicant).*(assess|waiting|review)|(assess|waiting).*(application)/i, permission: "admissions.view", example: "How many applications are waiting for assessment?",
    run: async () => {
      const r = await rows<{ stage: string; n: number }>(`select stage, count(*)::int n from applications where stage in ('documents','assessment') group by stage`);
      const a = r.find((x) => x.stage === "assessment")?.n ?? 0, d = r.find((x) => x.stage === "documents")?.n ?? 0;
      return { title: `${a} applications are at assessment`, lines: [`${d} more are still waiting on documents.`], source: "Admissions applications", href: "/admissions" };
    },
  },
  {
    keys: /agen(cy|cies|t).*(review|due)/i, permission: "governance.view", example: "Which education agencies are due for review?",
    run: async () => {
      const list = await rows<{ name: string; next_review: string; status: string }>(`select name, next_review, status from agencies where status in ('approved','under_review') and next_review <= current_date + 60 order by next_review`);
      return { title: `${list.length} agencies due for review in the next 60 days`, lines: list.map((a) => `${a.name} — ${day(a.next_review)} (${a.status.replace("_", " ")})`), source: "Agency register", href: "/governance" };
    },
  },
  {
    keys: /(student).*(follow|risk|adviser|support)|(at.?risk)/i, permission: "students.view", example: "Which students require adviser follow-up?",
    run: async () => {
      const list = await rows<{ id: string; full_name: string; adviser: string }>(
        `select s.id, s.full_name, u.full_name adviser from students s left join users u on u.id = s.adviser_id where s.academic_standing = 'at_risk' and s.status = 'active' order by s.full_name limit 12`);
      return { title: `${list.length} students are flagged at risk`, lines: [...list.map((s) => `${s.full_name} (${s.id}) — adviser ${s.adviser}`), "Flags are signals for support, not judgements. Advisers check the data first."], source: "Student records", href: "/students?standing=at_risk" };
    },
  },
  {
    keys: /(room|classroom|asset|maintenance|repair|work order)/i, permission: "campus.view", example: "Which classrooms have unresolved maintenance problems?",
    run: async () => {
      const list = await rows<{ name: string; room: string; status: string }>(`select a.name, r.name room, a.status from assets a join rooms r on r.id = a.room_id where a.status <> 'operational'`);
      return { title: list.length ? `${list.length} assets need attention` : "No unresolved maintenance problems", lines: list.map((a) => `${a.name} in ${a.room} — ${a.status}`), source: "Campus assets", href: "/campus" };
    },
  },
  {
    keys: /(regulat|compliance|evidence|obligation|deadline)/i, permission: "governance.view", example: "What regulatory evidence is outstanding this month?",
    run: async () => {
      const list = await rows<{ title: string; due_on: string; evidence_count: number }>(`select title, due_on, evidence_count from obligations where status <> 'complete' and due_on <= current_date + 30 order by due_on`);
      return { title: `${list.length} obligations due within 30 days`, lines: list.map((o) => `${o.title} — due ${day(o.due_on)}, ${o.evidence_count} evidence files`), source: "Obligation register", href: "/governance" };
    },
  },
  {
    keys: /(approv)/i, permission: "staff", example: "What approvals are pending?",
    run: async () => {
      const list = await rows<{ title: string; kind: string }>(`select title, kind from approvals where status = 'pending' order by created_at`);
      return { title: `${list.length} approvals are pending`, lines: list.map((a) => `${a.title} (${a.kind})`), source: "Shared approvals", href: "/approvals" };
    },
  },
  {
    keys: /(brief|summary|overview|ceo|weekly)/i, permission: "command.view", example: "Prepare the CEO's weekly management briefing.",
    run: async () => ({ title: "Management briefing", lines: briefing(await getCommandCentre()), source: "Executive Command Centre metrics", href: "/" }),
  },
];

export function examples(u: SessionUser) {
  return INTENTS.filter((i) => (i.permission === "staff" ? u.role !== "student" : has(u, i.permission))).map((i) => i.example);
}

export async function ask(u: SessionUser, question: string): Promise<Answer> {
  const intent = INTENTS.find((i) => i.keys.test(question));
  if (!intent) return { title: "I can't answer that reliably yet", lines: ["In Stage 1 I only answer questions I can ground in MIHE ONE records. Try one of the suggested questions."], source: null, unknown: true };
  const allowed = intent.permission === "staff" ? u.role !== "student" : has(u, intent.permission);
  if (!allowed) return { title: "That information isn't available to your role", lines: ["I only use data you are permitted to see."], source: null, unknown: true };
  return intent.run(u);
}
