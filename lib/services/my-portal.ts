import "server-only";
import { one, rows, tx } from "@/lib/db";
import { audit } from "@/lib/workflow/engine";
import type { SessionUser } from "@/lib/auth/session";
import * as portal from "@/lib/services/portal";
import * as connect from "@/lib/services/connect";
import { DEFAULT_LAYOUT, QUICK_LINKS, normaliseLayout } from "@/lib/my/nav";
import { defaultSettings, type PortalSettings } from "@/lib/my/settings";
import { formByName } from "@/lib/my/forms";
import { MAX_UNITS } from "@/lib/my/config";
import type {
  Announcement, Assessment, ClassOption, Community, CommunityPost, Conversation, DocumentItem, Fee, FormHistory, FormRequest, Hold, Notification, PlanPeriod,
  PortalData, PortalEvent, Receipt, StudySpace, Task, Unit, WidgetLayoutItem,
} from "@/lib/my/types";

/**
 * My MIHE, combined portal: the Base44 design's data shape, built from the student's own record.
 * Like lib/services/portal.ts, every function takes the student id from the session only.
 */
function own(user: SessionUser): string {
  if (user.role !== "student" || !user.student_id) throw new Error("Only students can use My MIHE.");
  return user.student_id;
}

const DAY = 86400000;
const WEEKDAYS = ["", "Mon", "Tue", "Wed", "Thu", "Fri"];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const iso = (v: string | Date | null | undefined) => (v ? new Date(v).toISOString() : "");
const shortLabel = (label: string) => label.replace("Trimester ", "T").replace(", ", " ");

function assessmentType(title: string) {
  const t = title.toLowerCase();
  if (t.includes("exam")) return "Exam";
  if (t.includes("quiz") || t.includes("test")) return "Quiz";
  if (t.includes("project") || t.includes("milestone")) return "Project";
  if (t.includes("presentation")) return "Presentation";
  if (t.includes("portfolio") || t.includes("journal")) return "Portfolio";
  return "Assignment";
}

function notificationType(title: string) {
  const t = title.toLowerCase();
  if (/due|assignment|assessment|exam/.test(t)) return "Assessment";
  if (/agreement|accept|confirm/.test(t)) return "Action";
  if (/information needed|request|mc-|update on/.test(t)) return "Forms";
  if (/announcement/.test(t)) return "Announcement";
  if (/instalment|fee|payment|receipt|invoice/.test(t)) return "Fees";
  if (/rsvp|event|waitlist/.test(t)) return "Event";
  if (/withdraw|enrol/.test(t)) return "Enrolment";
  return "Update";
}

const FORM_STATUS: Record<string, string> = { new: "Submitted", in_progress: "In review", awaiting_student: "More information needed", resolved: "Decided", closed: "Decided" };

type Profile = {
  preferred_name: string | null; date_of_birth: string | null; mobile: string | null; address: string | null; visa_type: string | null; visa_expiry: string | null;
  emergency_name: string | null; emergency_relation: string | null; emergency_phone: string | null; attendance_pct: number | null; starred_links: string[];
  widget_layout: WidgetLayoutItem[] | null; settings: PortalSettings | null;
};

export async function getMyPortal(user: SessionUser): Promise<PortalData> {
  const sid = own(user);
  const base = await portal.getPortal(user);
  const [profile, periods, allActivities, communities, posts, documents, receipts, spaces, convs, messages, notes, cases, caseNotes, checkins] = await Promise.all([
    one<Profile>(`select preferred_name, date_of_birth::text, mobile, address, visa_type, visa_expiry::text, emergency_name, emergency_relation, emergency_phone, attendance_pct, starred_links, widget_layout, settings
                    from student_profiles where student_id = $1`, [sid]),
    rows<{ id: string; label: string; starts_on: string; ends_on: string }>(`select id, label, starts_on::text, ends_on::text from study_periods order by starts_on`),
    rows<portal.Activity>(`select a.id, a.unit_code, u.name unit_name, a.kind, a.weekday, to_char(a.starts,'HH24:MI') starts, to_char(a.ends,'HH24:MI') ends, a.room, c.name campus, a.capacity,
                                  a.base_taken + (select count(*)::int from class_registrations r where r.activity_id = a.id) taken,
                                  exists(select 1 from class_registrations r where r.activity_id = a.id and r.student_id = $1) mine
                             from class_activities a join units u on u.code = a.unit_code join campuses c on c.id = a.campus_id
                            where a.period_id = $2 and a.unit_code in (select unit_code from enrolments where student_id = $1 and period_id = $2 and status = 'enrolled')
                            order by a.weekday, a.starts`, [sid, base.period?.id ?? ""]),
    rows<{ id: string; name: string; description: string; category: string; members: number; joined: boolean; unread: number }>(
      `select c.id, c.name, c.description, c.category, c.base_members + (select count(*)::int from community_members m where m.community_id = c.id) members,
              m.user_id is not null joined,
              case when m.user_id is null then 0 else (select count(*)::int from community_posts p where p.community_id = c.id and p.created_at > m.last_read_at and p.author_user_id is distinct from $1) end unread
         from communities c left join community_members m on m.community_id = c.id and m.user_id = $1 order by c.id`, [user.id]),
    rows<{ id: string; community: string; author: string; body: string; created_at: string; reactions: number; comments: number; reacted: boolean }>(
      `select p.id, c.name community, p.author_label author, p.body, p.created_at, p.base_reactions + (select count(*)::int from post_reactions r where r.post_id = p.id) reactions, p.comments,
              exists(select 1 from post_reactions r where r.post_id = p.id and r.user_id = $1) reacted
         from community_posts p join communities c on c.id = p.community_id order by p.created_at desc`, [user.id]),
    rows<{ id: string; title: string; type: string; issued_at: string; official: boolean }>(`select id, title, type, issued_at, official from student_documents where student_id = $1 order by issued_at desc`, [sid]),
    rows<{ id: string; number: string; paid_at: string; channel: string; amount_cents: number; description: string }>(`select id, number, paid_at, channel, amount_cents, description from receipts where student_id = $1 order by paid_at desc`, [sid]),
    rows<{ id: string; name: string; campus: string; seats: number; occupied: number; quiet: boolean; computers: boolean; bookable: boolean; booked: string | null }>(
      `select s.id, s.name, s.campus, s.seats, least(s.seats, s.base_occupied + (select count(*)::int from space_bookings b where b.space_id = s.id and b.cancelled_at is null)) occupied,
              s.quiet, s.computers, s.bookable, (select b.slot from space_bookings b where b.space_id = s.id and b.student_id = $1 and b.cancelled_at is null) booked
         from study_spaces s order by s.id`, [sid]),
    rows<{ id: string; name: string; role: string }>(`select id, name, role from conversations where student_id = $1 order by id`, [sid]),
    rows<{ conversation_id: string; from_student: boolean; body: string; created_at: string; read_at: string | null }>(
      `select m.conversation_id, m.from_student, m.body, m.created_at, m.read_at from conversation_messages m join conversations c on c.id = m.conversation_id where c.student_id = $1 order by m.created_at, m.id`, [sid]),
    rows<{ id: string; title: string; body: string; read_at: string | null; created_at: string }>(`select id, title, body, read_at, created_at from notifications where recipient_id = $1 order by created_at desc limit 30`, [user.id]),
    rows<{ id: string; number: string; subject: string; description: string; status: string; created_at: string; category: string; team: string; sla_hours: number }>(
      `select c.id, c.number, c.subject, c.description, c.status, c.created_at, sc.name category, c.assigned_team team, sc.sla_hours
         from cases c join service_categories sc on sc.id = c.category_id where c.student_id = $1 order by c.created_at desc`, [sid]),
    rows<{ case_id: string; body: string; created_at: string; from_student: boolean }>(
      `select n.case_id, n.body, n.created_at, coalesce(u.role = 'student', false) from_student from case_notes n join cases c on c.id = n.case_id left join users u on u.id = n.author_id
        where c.student_id = $1 and not n.internal order by n.created_at`, [sid]),
    rows<{ id: string; mood: number; created_at: string }>(`select id::text, mood, created_at from wellbeing_checkins where student_id = $1 order by created_at desc, id desc limit 10`, [sid]),
  ]);

  const today = new Date().toISOString().slice(0, 10);
  const st = base.student;
  const myPeriods = periods.filter((p) => p.starts_on >= (st.commenced_on ?? periods[0]?.starts_on ?? today));
  const firstIdx = periods.findIndex((p) => p.id === myPeriods[0]?.id);
  const position = (periodId: string) => {
    const idx = Math.max(0, periods.findIndex((p) => p.id === periodId) - Math.max(0, firstIdx));
    return { year: Math.floor(idx / 3) + 1, period: (idx % 3) + 1 };
  };
  const cur = base.period;
  const curPos = cur ? position(cur.id) : { year: 1, period: 1 };
  const next = base.next;

  const units: Unit[] = base.plan.map((u) => ({
    id: `${u.unit_code}-${u.period_id}`, code: u.unit_code, title: u.name, credit_points: u.credit_points, type: u.core ? "core" : "elective",
    ...position(u.period_id), period_id: u.period_id, period_label: u.period_label, status: u.status as Unit["status"], mark: u.mark, grade: u.grade,
    prerequisites: u.prerequisites, lms_url: u.status === "enrolled" ? `https://lms.mihe.invalid/units/${u.unit_code.toLowerCase()}` : undefined,
  }));
  const planPeriods: PlanPeriod[] = periods.filter((p) => p.starts_on > today).map((p) => ({ id: p.id, ...position(p.id), label: p.label, name: p.label }));

  const unitName = new Map(base.plan.map((u) => [u.unit_code, u.name]));
  const now = Date.now();
  const assessments: Assessment[] = base.assessments.map((a) => {
    const due = new Date(a.due_at).getTime();
    const status: Assessment["status"] = a.mark !== null ? "marked" : due < now ? "submitted" : due - now <= 7 * DAY ? "due" : "upcoming";
    return { id: a.id, unit_code: a.unit_code, unit_title: unitName.get(a.unit_code) ?? a.unit_code, title: a.title, type: assessmentType(a.title), weight: a.weight, due: iso(a.due_at), status, mark: a.mark, out_of: 100 };
  });

  const classOptions: ClassOption[] = allActivities.map((a) => ({
    id: a.id, unit_code: a.unit_code, unit_title: a.unit_name, type: cap(a.kind), day: WEEKDAYS[a.weekday], start: a.starts, end: a.ends, room: a.room, campus: a.campus, capacity: a.capacity, enrolled: a.taken, mine: a.mine,
  }));

  const fees: Fee[] = base.invoices.map((i) => ({
    id: i.id, description: i.description, amount: i.amount_cents / 100, paid: i.paid_cents / 100, due: iso(`${i.due_on}T12:59:00Z`),
    status: i.paid_cents >= i.amount_cents ? "paid" : i.due_on < today ? "overdue" : "upcoming", category: /LIB/.test(i.id) ? "Library" : "Tuition",
  }));
  const receiptList: Receipt[] = receipts.map((r) => ({ id: r.id, number: r.number, date: iso(r.paid_at), channel: r.channel, amount: r.amount_cents / 100, status: "paid", for_description: r.description }));

  const tasks: Task[] = [];
  const meta = new Map((await rows<{ id: string; category: string; important: boolean; pathway: string | null; step: number | null; cta_path: string | null }>(
    `select id, category, important, pathway, step, cta_path from student_tasks where student_id = $1`, [sid])).map((m) => [m.id, m]));
  for (const t of base.tasks) {
    const m = meta.get(t.id);
    tasks.push({
      id: t.id, title: t.title, detail: t.detail, category: m?.category ?? "General", source: t.source, mandatory: t.mandatory, important: m?.important ?? false,
      due: iso(t.due_at), status: t.completed_at ? "completed" : "current", pathway: m?.pathway ?? null, step: m?.step ?? null, cta_label: t.action_label,
      cta_path: m?.cta_path ?? null, action_kind: t.action_kind, personal: t.source === "Personal",
    });
  }

  const announcements: Announcement[] = base.announcements.map((a) => ({
    id: a.id, title: a.title, body: a.body, source: a.source, pinned: a.pinned, read: a.read, date: iso(a.published_at),
    source_type: /^[A-Z]{3}\d{3}/.test(a.source) || a.source.includes("·") ? "unit" : /society|association|club/i.test(a.source) ? "community" : "institution",
  }));
  const events: PortalEvent[] = base.events.map((e) => ({
    id: e.id, title: e.title, description: e.description, category: e.category, date: iso(e.starts_at), end: iso(e.ends_at), location: e.location, capacity: e.capacity, going: e.going, rsvp: e.mine, waitlisted: e.waitlisted,
  }));
  const holds: Hold[] = base.holds.map((h) => ({ id: h.id, title: h.reason, blocks: h.blocks, detail: h.how_to_clear, status: "active" }));

  const forms: FormRequest[] = cases.map((c) => {
    const known = c.subject.split(":")[0];
    const history: FormHistory[] = [{ status: "Submitted", date: iso(c.created_at), team: c.team, note: "Request received." }];
    const own_notes = caseNotes.filter((n) => n.case_id === c.id);
    own_notes.forEach((n, i) => {
      const lastStaff = !n.from_student && own_notes.slice(i + 1).every((x) => x.from_student);
      history.push({ status: n.from_student ? "You replied" : lastStaff && c.status === "awaiting_student" ? "More information needed" : "In review", date: iso(n.created_at), team: n.from_student ? "You" : c.team, note: n.body });
    });
    if (c.status === "resolved" || c.status === "closed") history.push({ status: "Decided", date: iso(c.created_at), team: c.team, note: "Your request has been decided. Check your messages for the outcome." });
    return { id: c.id, form_name: formByName(known) ? known : c.category, status: FORM_STATUS[c.status] ?? c.status, submitted_date: iso(c.created_at), expected: `${Math.max(1, Math.round(c.sla_hours / 24))} business days`, history, detail: `${c.number} · ${c.description}` };
  });

  const conversations: Conversation[] = convs.map((c) => {
    const msgs = messages.filter((m) => m.conversation_id === c.id);
    return {
      id: c.id, name: c.name, role: c.role, last_message: msgs.at(-1)?.body ?? "", unread: msgs.filter((m) => !m.from_student && !m.read_at).length,
      messages: msgs.map((m) => ({ from: m.from_student ? "me" : "them", text: m.body, at: iso(m.created_at) })),
    };
  });
  const notifications: Notification[] = notes.map((n) => ({ id: n.id, title: n.title, preview: n.body, type: notificationType(n.title), read: Boolean(n.read_at), date: iso(n.created_at) }));
  const communityList: Community[] = communities;
  const postList: CommunityPost[] = posts.map((p) => ({ id: p.id, community: p.community, author: p.author, body: p.body, date: iso(p.created_at), reactions: p.reactions, comments: p.comments, reacted: p.reacted }));
  const documentList: DocumentItem[] = documents.map((d) => ({ id: d.id, title: d.title, type: d.type, issued: iso(d.issued_at), official: d.official }));
  const studySpaces: StudySpace[] = spaces;

  const passed = base.plan.filter((u) => u.status === "passed");
  const lastPlan = periods.find((p) => p.id === base.plan.at(-1)?.period_id);
  const totalUnits = st.total_units || 24;
  const week = base.week ?? 1;
  const agreementTask = base.tasks.find((t) => t.action_kind === "accept_agreement");
  const fallbackEnd = new Date(now + 365 * DAY).toISOString();

  return {
    now: new Date(now).toISOString(),
    period: {
      name: cur?.label ?? "Between study periods", short: cur ? shortLabel(cur.label) : "Break", week, weeks: 12,
      start: iso(cur?.starts_on), end: iso(cur?.ends_on), census: iso(cur ? `${cur.census_on}T12:59:00Z` : null), lastWithdraw: iso(cur ? `${cur.last_withdraw_on}T12:59:00Z` : null),
      next: next ? { name: next.label, start: iso(next.starts_on), enrolmentOpens: new Date(new Date(next.starts_on).getTime() - 56 * DAY).toISOString() } : null,
    },
    planPeriods,
    intake: myPeriods[0]?.label ?? "",
    courseEnd: lastPlan ? iso(lastPlan.ends_on) : fallbackEnd,
    student: {
      full_name: st.full_name, preferred_name: profile?.preferred_name || st.full_name.split(" ")[0], student_id: st.id, course_code: st.programme_code, course_title: st.programme,
      campus: st.campus, year: curPos.year, period: `Year ${curPos.year} · Trimester ${curPos.period}`, week, weeks_total: 12, standing: cap(st.academic_standing.replace(/_/g, " ")),
      attendance: profile?.attendance_pct ?? 90, gpa: base.stats.gpa, credits_completed: passed.reduce((n, u) => n + u.credit_points, 0), credits_required: totalUnits * 12,
      units_passed: passed.length, units_total: totalUnits, email: st.email, mobile: profile?.mobile ?? "", address: profile?.address ?? "", date_of_birth: profile?.date_of_birth ?? "",
      visa_type: st.international ? profile?.visa_type ?? "" : "", visa_expiry: st.international ? profile?.visa_expiry ?? "" : "",
      emergency_name: profile?.emergency_name ?? "", emergency_relation: profile?.emergency_relation ?? "", emergency_phone: profile?.emergency_phone ?? "",
      starred_links: profile?.starred_links ?? [], gpa_by_period: base.stats.gpaHistory.map((g) => ({ period: g.label, gpa: g.value })),
      agreement_accepted: !agreementTask || Boolean(agreementTask.completed_at), international: st.international,
    },
    units, assessments,
    classes: classOptions.filter((c) => c.mine).map((c) => ({ id: c.id, unit_code: c.unit_code, unit_title: c.unit_title, type: c.type, day: c.day, start: c.start, end: c.end, room: c.room, campus: c.campus, capacity: c.capacity, enrolled: c.enrolled })),
    classOptions, fees, receipts: receiptList, tasks, announcements, events, communities: communityList, communityPosts: postList, forms, documents: documentList, holds,
    notifications, studySpaces, conversations,
    quickLinks: QUICK_LINKS.map((q) => ({ key: q.key, label: q.label, to: q.to })),
    widgetLayout: normaliseLayout(profile?.widget_layout ?? DEFAULT_LAYOUT),
    wellbeing: checkins.map((c) => ({ id: c.id, mood: c.mood, date: iso(c.created_at) })),
    settings: { ...defaultSettings(), ...(profile?.settings ?? {}) },
  };
}

// ───────────────────────── Profile and preferences ─────────────────────────

export type ProfilePatch = { preferred_name?: string; address?: string; mobile?: string; emergency_name?: string; emergency_phone?: string };

async function ensureProfile(t: { query: (sql: string, p?: unknown[]) => Promise<unknown> }, sid: string) {
  await t.query(`insert into student_profiles(student_id) values ($1) on conflict (student_id) do nothing`, [sid]);
}

/** Saving contact details also completes the "confirm your details" task, if one is open. */
export async function updateProfile(user: SessionUser, patch: ProfilePatch) {
  const sid = own(user);
  const fields = (["preferred_name", "address", "mobile", "emergency_name", "emergency_phone"] as const).filter((k) => patch[k] !== undefined);
  if (!fields.length) throw new Error("Nothing to save.");
  return tx(async (t) => {
    await ensureProfile(t, sid);
    await t.query(`update student_profiles set ${fields.map((f, i) => `${f} = $${i + 2}`).join(", ")}, updated_at = now() where student_id = $1`, [sid, ...fields.map((f) => patch[f])]);
    const confirmed = (await t.query<{ id: string }>(`update student_tasks set completed_at = now() where student_id = $1 and action_kind = 'confirm_details' and completed_at is null returning id`, [sid])).rows;
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "student.profile_updated", subjectType: "student", subjectId: sid, detail: { fields } });
    if (confirmed.length) await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "student.details_confirmed", subjectType: "student", subjectId: sid, detail: { task: confirmed[0].id } });
    return { confirmedTask: confirmed.length > 0 };
  });
}

export async function savePreferences(user: SessionUser, prefs: { widget_layout?: WidgetLayoutItem[]; starred_links?: string[]; settings?: PortalSettings }) {
  const sid = own(user);
  await tx(async (t) => {
    await ensureProfile(t, sid);
    if (prefs.widget_layout) await t.query(`update student_profiles set widget_layout = $2, updated_at = now() where student_id = $1`, [sid, JSON.stringify(normaliseLayout(prefs.widget_layout))]);
    if (prefs.starred_links) await t.query(`update student_profiles set starred_links = $2, updated_at = now() where student_id = $1`, [sid, prefs.starred_links]);
    if (prefs.settings) await t.query(`update student_profiles set settings = $2, updated_at = now() where student_id = $1`, [sid, JSON.stringify(prefs.settings)]);
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "student.preferences_saved", subjectType: "student", subjectId: sid, detail: { keys: Object.keys(prefs) } });
  });
}

export async function toggleStar(user: SessionUser, key: string) {
  const sid = own(user);
  if (!QUICK_LINKS.some((q) => q.key === key)) throw new Error("Unknown link.");
  return tx(async (t) => {
    await ensureProfile(t, sid);
    const cur = (await t.query<{ starred_links: string[] }>(`select starred_links from student_profiles where student_id = $1 for update`, [sid])).rows[0].starred_links;
    const starred = !cur.includes(key);
    await t.query(`update student_profiles set starred_links = $2, updated_at = now() where student_id = $1`, [sid, starred ? [...cur, key] : cur.filter((k) => k !== key)]);
    return starred;
  });
}

// ───────────────────────── Study plan ─────────────────────────

export async function acceptAgreement(user: SessionUser) {
  return completeActionTask(user, "accept_agreement");
}

/** Confirm contact details as they stand, for the census details check. */
export async function confirmDetails(user: SessionUser) {
  return completeActionTask(user, "confirm_details");
}

async function completeActionTask(user: SessionUser, kind: "accept_agreement" | "confirm_details") {
  const sid = own(user);
  const task = await one<{ id: string }>(`select id from student_tasks where student_id = $1 and action_kind = $2 and completed_at is null`, [sid, kind]);
  if (!task) return false;
  await portal.respondToTask(user, task.id);
  return true;
}

/** Swap a current unit for a planned one. Only before census, so the record and fees stay clean. */
export async function swapUnit(user: SessionUser, fromCode: string, toCode: string) {
  const sid = own(user);
  return tx(async (t) => {
    const from = (await t.query<{ id: string; period_id: string; census_on: string }>(
      `select e.id, e.period_id, sp.census_on::text from enrolments e join study_periods sp on sp.id = e.period_id
        where e.student_id = $1 and e.unit_code = $2 and e.status = 'enrolled' and sp.starts_on <= current_date and sp.ends_on >= current_date for update of e`, [sid, fromCode])).rows[0];
    if (!from) throw new Error(`You are not enrolled in ${fromCode} this trimester.`);
    if (new Date().toISOString().slice(0, 10) > from.census_on) throw new Error("Census has passed, so units can no longer be swapped this trimester. You can still withdraw.");
    const to = (await t.query<{ id: string; period_id: string; prerequisites: string[] }>(
      `select e.id, e.period_id, u.prerequisites from enrolments e join units u on u.code = e.unit_code where e.student_id = $1 and e.unit_code = $2 and e.status = 'planned' for update of e`, [sid, toCode])).rows[0];
    if (!to) throw new Error(`${toCode} is not in your study plan.`);
    const passed = new Set((await t.query<{ unit_code: string }>(`select unit_code from enrolments where student_id = $1 and status = 'passed'`, [sid])).rows.map((r) => r.unit_code));
    const missing = to.prerequisites.filter((p) => !passed.has(p));
    if (missing.length) throw new Error(`${toCode} needs ${missing.join(" and ")} first.`);
    await t.query(`update enrolments set status = 'planned', period_id = $2, updated_at = now() where id = $1`, [from.id, to.period_id]);
    await t.query(`update enrolments set status = 'enrolled', period_id = $2, updated_at = now() where id = $1`, [to.id, from.period_id]);
    await t.query(`delete from class_registrations where student_id = $1 and activity_id in (select id from class_activities where unit_code = $2 and period_id = $3)`, [sid, fromCode, from.period_id]);
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "enrolment.unit_swapped", subjectType: "student", subjectId: sid, detail: { from: fromCode, to: toCode, period: from.period_id } });
  });
}

/** Move a planned unit to another future trimester, checking prerequisites order and the load limit. */
export async function movePlannedUnit(user: SessionUser, code: string, periodId: string) {
  const sid = own(user);
  return tx(async (t) => {
    const target = (await t.query<{ id: string; label: string; starts_on: string }>(`select id, label, starts_on::text from study_periods where id = $1 and starts_on > current_date`, [periodId])).rows[0];
    if (!target) throw new Error("Choose an upcoming trimester.");
    const unit = (await t.query<{ id: string; prerequisites: string[] }>(
      `select e.id, u.prerequisites from enrolments e join units u on u.code = e.unit_code where e.student_id = $1 and e.unit_code = $2 and e.status = 'planned' for update of e`, [sid, code])).rows[0];
    if (!unit) throw new Error(`${code} is not a planned unit.`);
    const load = (await t.query<{ n: number }>(`select count(*)::int n from enrolments where student_id = $1 and period_id = $2 and status in ('planned','enrolled') and unit_code <> $3`, [sid, periodId, code])).rows[0].n;
    if (load >= MAX_UNITS) throw new Error(`${target.label} already has ${MAX_UNITS} units. Move another unit out first.`);
    const earlier = new Set((await t.query<{ unit_code: string }>(
      `select e.unit_code from enrolments e join study_periods sp on sp.id = e.period_id where e.student_id = $1 and (e.status in ('passed','enrolled') or (e.status = 'planned' and sp.starts_on < $2::date))`, [sid, target.starts_on])).rows.map((r) => r.unit_code));
    const missing = unit.prerequisites.filter((p) => !earlier.has(p));
    if (missing.length) throw new Error(`${code} needs ${missing.join(" and ")} in an earlier trimester.`);
    const dependents = (await t.query<{ unit_code: string }>(
      `select e.unit_code from enrolments e join units u on u.code = e.unit_code join study_periods sp on sp.id = e.period_id
        where e.student_id = $1 and e.status = 'planned' and $2 = any(u.prerequisites) and sp.starts_on <= $3::date`, [sid, code, target.starts_on])).rows;
    if (dependents.length) throw new Error(`${dependents[0].unit_code} needs ${code} first, so ${code} can't move that late.`);
    await t.query(`update enrolments set period_id = $2, updated_at = now() where id = $1`, [unit.id, periodId]);
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "study_plan.unit_moved", subjectType: "student", subjectId: sid, detail: { unit: code, period: periodId } });
    return target.label;
  });
}

// ───────────────────────── Fees (demo checkout) ─────────────────────────

/** Demo checkout only: marks invoices paid and issues a receipt. No payment provider is connected and no money moves. */
export async function recordDemoPayment(user: SessionUser, invoiceIds: string[]) {
  const sid = own(user);
  return tx(async (t) => {
    const due = (await t.query<{ id: string; description: string; owing: number }>(
      `select id, description, (amount_cents - paid_cents)::int owing from invoices where student_id = $1 and id = any($2) and paid_cents < amount_cents for update`, [sid, invoiceIds])).rows;
    if (!due.length) throw new Error("Choose at least one unpaid item.");
    const total = due.reduce((n, d) => n + d.owing, 0);
    await t.query(`update invoices set paid_cents = amount_cents where id = any($1)`, [due.map((d) => d.id)]);
    const seq = (await t.query<{ n: number }>(`select count(*)::int + 185 n from receipts`)).rows[0].n;
    const number = `RCPT-${String(seq).padStart(6, "0")}`;
    await t.query(`insert into receipts values ($1,$2,$3,'Demo checkout (no money moved)',$4,$5)`, [`RC-${Date.now().toString(36)}`, sid, number, total, due.map((d) => d.description).join("; ")]);
    const cleared = due.some((d) => /library/i.test(d.description))
      ? (await t.query(`update holds set cleared_at = now() where student_id = $1 and cleared_at is null and reason ilike '%library%' returning id`, [sid])).rows.length : 0;
    await t.query(`insert into notifications(recipient_id, channel, title, body) values ($1,'in_app',$2,$3)`, [user.id, `Receipt ${number}`, `A$${(total / 100).toFixed(2)} recorded (demo checkout).`]);
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "finance.demo_payment_recorded", subjectType: "student", subjectId: sid, detail: { invoices: due.map((d) => d.id), total_cents: total, receipt: number, holds_cleared: cleared } });
    return { number, total, holdsCleared: cleared };
  });
}

// ───────────────────────── Requests (forms → Connect cases) ─────────────────────────

export async function submitForm(user: SessionUser, name: string, details: string) {
  const sid = own(user);
  const form = formByName(name);
  if (!form) throw new Error("Choose a form from the list.");
  const c = await connect.createCase(user, { student_id: sid, category_id: form.category, subject: `${form.name}: ${details.split("\n")[0].slice(0, 80)}`, description: details, priority: "normal" });
  return { number: c.number, team: form.team };
}

export async function replyToForm(user: SessionUser, caseId: string, text: string) {
  own(user);
  await connect.addCaseNote(user, caseId, text, false);
}

export async function bookCounselling(user: SessionUser) {
  const sid = own(user);
  const c = await connect.createCase(user, { student_id: sid, category_id: "wellbeing", subject: "Counselling appointment request", description: "Requested from the Wellbeing page in My MIHE. Please contact me to arrange a time.", priority: "normal" });
  return c.number;
}

export async function askHandOff(user: SessionUser, question: string) {
  const sid = own(user);
  const c = await connect.createCase(user, { student_id: sid, category_id: "academic", subject: `Question from Ask MIHE: ${question.slice(0, 80)}`, description: question, priority: "normal" });
  return c.number;
}

/** An unofficial transcript is issued straight away from the record. Official copies go through Registry. */
export async function requestTranscript(user: SessionUser) {
  const sid = own(user);
  await tx(async (t) => {
    await t.query(`insert into student_documents(id, student_id, title, type, official) values ($1,$2,'Unofficial academic transcript','Transcript',false)`, [`DOC-${Date.now().toString(36)}`, sid]);
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "document.transcript_issued", subjectType: "student", subjectId: sid, detail: { official: false } });
  });
}

// ───────────────────────── Campus life ─────────────────────────

export async function joinCommunity(user: SessionUser, communityId: string) {
  own(user);
  return tx(async (t) => {
    const c = (await t.query<{ name: string }>(`select name from communities where id = $1`, [communityId])).rows[0];
    if (!c) throw new Error("Community not found.");
    await t.query(`insert into community_members(user_id, community_id) values ($1,$2) on conflict do nothing`, [user.id, communityId]);
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "community.joined", subjectType: "community", subjectId: communityId });
    return c.name;
  });
}

export async function leaveCommunity(user: SessionUser, communityId: string) {
  own(user);
  return tx(async (t) => {
    const c = (await t.query<{ name: string }>(`select name from communities where id = $1`, [communityId])).rows[0];
    if (!c) throw new Error("Community not found.");
    await t.query(`delete from community_members where user_id = $1 and community_id = $2`, [user.id, communityId]);
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "community.left", subjectType: "community", subjectId: communityId });
    return c.name;
  });
}

export async function postToCommunity(user: SessionUser, communityId: string, body: string) {
  own(user);
  return tx(async (t) => {
    const member = (await t.query(`select 1 from community_members where user_id = $1 and community_id = $2`, [user.id, communityId])).rows.length;
    if (!member) throw new Error("Join the community before posting.");
    const [first, last] = user.full_name.split(" ");
    const id = `CP-${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
    await t.query(`insert into community_posts(id, community_id, author_user_id, author_label, body) values ($1,$2,$3,$4,$5)`, [id, communityId, user.id, `${first} ${last ? `${last[0]}.` : ""}`.trim(), body]);
    await t.query(`update community_members set last_read_at = now() where user_id = $1 and community_id = $2`, [user.id, communityId]);
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "community.posted", subjectType: "community", subjectId: communityId, detail: { post: id } });
    return id;
  });
}

export async function toggleReaction(user: SessionUser, postId: string) {
  own(user);
  return tx(async (t) => {
    if (!(await t.query(`select 1 from community_posts where id = $1`, [postId])).rows.length) throw new Error("Post not found.");
    const removed = (await t.query(`delete from post_reactions where user_id = $1 and post_id = $2 returning post_id`, [user.id, postId])).rows.length;
    if (!removed) await t.query(`insert into post_reactions(user_id, post_id) values ($1,$2)`, [user.id, postId]);
    return !removed;
  });
}

export async function markCommunityRead(user: SessionUser, communityId: string) {
  own(user);
  await tx((t) => t.query(`update community_members set last_read_at = now() where user_id = $1 and community_id = $2`, [user.id, communityId]));
}

/** Book a seat for the next hour, or cancel the booking you already hold. */
export async function toggleSpaceBooking(user: SessionUser, spaceId: string) {
  const sid = own(user);
  return tx(async (t) => {
    const s = (await t.query<{ name: string; seats: number; occupied: number; bookable: boolean }>(
      `select name, seats, base_occupied + (select count(*)::int from space_bookings b where b.space_id = s.id and b.cancelled_at is null) occupied, bookable from study_spaces s where id = $1 for update`, [spaceId])).rows[0];
    if (!s) throw new Error("Study space not found.");
    const cancelled = (await t.query(`update space_bookings set cancelled_at = now() where space_id = $1 and student_id = $2 and cancelled_at is null returning id`, [spaceId, sid])).rows.length;
    if (!cancelled) {
      if (!s.bookable) throw new Error(`${s.name} is drop-in only.`);
      if (s.occupied >= s.seats) throw new Error(`${s.name} is full right now. Try another space.`);
      await t.query(`insert into space_bookings(space_id, student_id, slot) values ($1,$2,'the next hour')`, [spaceId, sid]);
    }
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: cancelled ? "space.booking_cancelled" : "space.booked", subjectType: "study_space", subjectId: spaceId });
    return { name: s.name, booked: !cancelled };
  });
}

// ───────────────────────── Inbox ─────────────────────────

export async function markNotificationsRead(user: SessionUser, id?: string) {
  own(user);
  await tx((t) => t.query(`update notifications set read_at = now() where recipient_id = $1 and read_at is null and ($2::uuid is null or id = $2::uuid)`, [user.id, id ?? null]));
}

export async function sendMessage(user: SessionUser, conversationId: string, text: string) {
  const sid = own(user);
  await tx(async (t) => {
    const c = (await t.query(`select 1 from conversations where id = $1 and student_id = $2`, [conversationId, sid])).rows.length;
    if (!c) throw new Error("Conversation not found.");
    await t.query(`update conversation_messages set read_at = now() where conversation_id = $1 and read_at is null`, [conversationId]);
    await t.query(`insert into conversation_messages(conversation_id, from_student, body, read_at) values ($1,true,$2,now())`, [conversationId, text]);
    await audit(t, { actorId: user.id, actorLabel: user.full_name, action: "message.sent", subjectType: "conversation", subjectId: conversationId });
  });
}

export async function markConversationRead(user: SessionUser, conversationId: string) {
  const sid = own(user);
  await tx((t) => t.query(`update conversation_messages set read_at = now() where read_at is null and conversation_id = (select id from conversations where id = $1 and student_id = $2)`, [conversationId, sid]));
}
