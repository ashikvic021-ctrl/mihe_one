import { GUIDES, PEOPLE, SERVICES } from "./directory";
import type { PortalData } from "./types";

export type SearchItem = { id: string; title: string; subtitle?: string; to?: string; action?: "ask"; type: string };

export const SEARCH_ACTIONS: SearchItem[] = [
  { id: "a-pay", title: "Pay my fees", subtitle: "Open fees and payments", to: "/me/fees", type: "Action" },
  { id: "a-enrol", title: "Enrol in units", subtitle: "Choose units for the next study period", to: "/me/enrolment", type: "Action" },
  { id: "a-withdraw", title: "Withdraw from a unit", subtitle: "Check dates and consequences", to: "/me/enrolment", type: "Action" },
  { id: "a-advice", title: "Book course advice", subtitle: "Talk to a course adviser", to: "/me/services", type: "Action" },
  { id: "a-counselling", title: "Book counselling", subtitle: "Confidential wellbeing appointment", to: "/me/wellbeing", type: "Action" },
  { id: "a-transcript", title: "Request a transcript", subtitle: "Unofficial academic transcript", to: "/me/documents", type: "Action" },
  { id: "a-ask", title: "Ask MIHE a question", subtitle: "Your own units, fees and dates", action: "ask", type: "Action" },
];

export function buildSearchIndex(data: PortalData) {
  const groups: { label: string; items: SearchItem[] }[] = [
    { label: "Actions", items: SEARCH_ACTIONS },
    { label: "Units", items: data.units.map((u) => ({ id: `unit-${u.code}`, title: `${u.code} · ${u.title}`, subtitle: `${u.status} · Year ${u.year}, Trimester ${u.period}`, to: "/me/course", type: "Units" })) },
    { label: "Tasks", items: data.tasks.map((t) => ({ id: `task-${t.id}`, title: t.title, subtitle: `${t.mandatory ? "Mandatory · " : ""}${t.status === "completed" ? "Completed" : t.source}`, to: "/me/tasks", type: "Tasks" })) },
    { label: "Assessments", items: data.assessments.map((a) => ({ id: `assessment-${a.id}`, title: a.title, subtitle: `${a.unit_code} · ${a.weight}% weighting`, to: "/me/assessments", type: "Assessments" })) },
    { label: "Fees", items: data.fees.map((f) => ({ id: `fee-${f.id}`, title: f.description, subtitle: `$${Number(f.amount).toFixed(2)} · ${f.status}`, to: "/me/fees", type: "Fees" })) },
    { label: "Announcements", items: data.announcements.map((a) => ({ id: `ann-${a.id}`, title: a.title, subtitle: a.source, to: "/me/announcements", type: "Announcements" })) },
    { label: "Events", items: data.events.map((e) => ({ id: `event-${e.id}`, title: e.title, subtitle: `${e.category} · ${e.location}`, to: "/me/events", type: "Events" })) },
    { label: "Documents", items: data.documents.map((d) => ({ id: `doc-${d.id}`, title: d.title, subtitle: `${d.type} · ${d.official ? "Official" : "Unofficial"}`, to: "/me/documents", type: "Documents" })) },
    { label: "People", items: PEOPLE.map((p) => ({ id: `person-${p.email}`, title: p.name, subtitle: `${p.role} · ${p.campus}`, to: "/me/directory", type: "People" })) },
    { label: "Rooms", items: [...new Set(data.classes.map((c) => c.room))].map((room) => ({ id: `room-${room}`, title: room, subtitle: "Teaching room", to: "/me/study-spaces", type: "Rooms" })) },
    { label: "Tools", items: SERVICES.map((s) => ({ id: `service-${s.name}`, title: s.name, subtitle: s.category, to: "/me/services", type: "Tools" })) },
    { label: "Guides", items: GUIDES.map((g) => ({ id: `guide-${g.title}`, title: g.title, subtitle: `Guide · ${g.minutes} min read`, to: "/me/guides", type: "Guides" })) },
  ];
  return groups.filter((g) => g.items.length > 0);
}
