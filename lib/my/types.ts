import type { PortalSettings } from "./settings";

/** Data shape of the My MIHE portal, as the Base44 design defined it. Built on the server from the database. */
export type Tone = "good" | "warn" | "danger" | "info" | "brand" | "neutral";

export type Student = {
  full_name: string; preferred_name: string; student_id: string; course_code: string; course_title: string; campus: string;
  year: number; period: string; week: number; weeks_total: number; standing: string; attendance: number; gpa: number;
  credits_completed: number; credits_required: number; units_passed: number; units_total: number; email: string;
  mobile: string; address: string; date_of_birth: string; visa_type: string; visa_expiry: string;
  emergency_name: string; emergency_relation: string; emergency_phone: string; starred_links: string[];
  gpa_by_period: { period: string; gpa: number }[]; agreement_accepted: boolean; international: boolean;
};
export type Unit = {
  id: string; code: string; title: string; credit_points: number; type: "core" | "elective"; year: number; period: number;
  period_id: string; period_label: string; status: "passed" | "failed" | "enrolled" | "planned" | "withdrawn"; mark: number | null; grade: string | null;
  prerequisites: string[]; lms_url?: string;
};
export type Assessment = {
  id: string; unit_code: string; unit_title: string; title: string; type: string; weight: number; due: string;
  status: "due" | "upcoming" | "submitted" | "marked"; mark: number | null; out_of: number;
};
export type ClassItem = {
  id: string; unit_code: string; unit_title: string; type: string; day: string; start: string; end: string; room: string;
  campus: string; capacity: number; enrolled: number;
};
export type ClassOption = ClassItem & { mine: boolean };
export type Fee = { id: string; description: string; amount: number; paid: number; due: string; status: "paid" | "overdue" | "upcoming"; category: string };
export type Receipt = { id: string; number: string; date: string; channel: string; amount: number; status: string; for_description: string };
export type Task = {
  id: string; title: string; detail: string; category: string; source: string; mandatory: boolean; important: boolean; due: string;
  status: "current" | "completed"; pathway: string | null; step: number | null; cta_label: string | null; cta_path: string | null;
  action_kind: string | null; personal: boolean;
};
export type Announcement = { id: string; title: string; body: string; source: string; source_type: "institution" | "unit" | "community"; pinned: boolean; read: boolean; date: string };
export type PortalEvent = { id: string; title: string; description: string; category: string; date: string; end: string; location: string; capacity: number; going: number; rsvp: boolean; waitlisted: boolean };
export type Community = { id: string; name: string; description: string; category: string; joined: boolean; members: number; unread: number };
export type CommunityPost = { id: string; community: string; author: string; body: string; date: string; reactions: number; comments: number; reacted?: boolean };
export type FormHistory = { status: string; date: string; team: string; note: string };
export type FormRequest = { id: string; form_name: string; status: string; submitted_date: string; expected: string; history: FormHistory[]; detail?: string };
export type DocumentItem = { id: string; title: string; type: string; issued: string; official: boolean };
export type Hold = { id: string; title: string; blocks: string; detail: string; status: "active" | "cleared" };
export type Notification = { id: string; title: string; preview: string; type: string; read: boolean; date: string };
export type StudySpace = { id: string; name: string; campus: string; seats: number; occupied: number; quiet: boolean; computers: boolean; bookable: boolean; booked?: string | null };
export type Message = { from: "me" | "them"; text: string; at: string };
export type Conversation = { id: string; name: string; role: string; last_message: string; unread: number; messages: Message[] };
export type QuickLink = { key: string; label: string; to: string };
export type WidgetSize = "sm" | "md" | "lg";
export type WidgetLayoutItem = { widget: string; order: number; size: WidgetSize; hidden: boolean };
export type Checkin = { id: string; mood: number; date: string };
export type PeriodInfo = {
  name: string; short: string; week: number; weeks: number; start: string; end: string; census: string; lastWithdraw: string;
  next: { name: string; start: string; enrolmentOpens: string } | null;
};

export type PlanPeriod = { id: string; year: number; period: number; label: string; name: string };

export type PortalData = {
  now: string;
  period: PeriodInfo;
  planPeriods: PlanPeriod[];
  intake: string;
  courseEnd: string;
  student: Student;
  units: Unit[];
  assessments: Assessment[];
  classes: ClassItem[];
  classOptions: ClassOption[];
  fees: Fee[];
  receipts: Receipt[];
  tasks: Task[];
  announcements: Announcement[];
  events: PortalEvent[];
  communities: Community[];
  communityPosts: CommunityPost[];
  forms: FormRequest[];
  documents: DocumentItem[];
  holds: Hold[];
  notifications: Notification[];
  studySpaces: StudySpace[];
  conversations: Conversation[];
  quickLinks: QuickLink[];
  widgetLayout: WidgetLayoutItem[];
  wellbeing: Checkin[];
  settings: PortalSettings;
};
