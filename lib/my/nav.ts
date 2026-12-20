import {
  AlarmClock, Award, BookMarked, BookOpen, CalendarClock, CalendarDays, CalendarPlus, CalendarRange, ClipboardList, Contact, DoorOpen, FileCheck2, FileText,
  FolderOpen, GraduationCap, HeartPulse, Laptop, LifeBuoy, LayoutDashboard, ListChecks, Mail, Megaphone, MessageSquare, PartyPopper, UserRound, Users, Wallet, Wrench,
  type LucideIcon,
} from "lucide-react";
import type { WidgetLayoutItem, WidgetSize } from "./types";

export type NavItem = { label: string; to?: string; icon: LucideIcon; exact?: boolean; badge?: "announcements" | "tasks"; action?: "ask" };

export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  { label: "Home", items: [
    { label: "Dashboard", to: "/me", icon: LayoutDashboard, exact: true },
    { label: "Today", to: "/me/today", icon: CalendarClock },
    { label: "Announcements", to: "/me/announcements", icon: Megaphone, badge: "announcements" },
    { label: "Tasks", to: "/me/tasks", icon: ListChecks, badge: "tasks" },
    { label: "Calendar", to: "/me/calendar", icon: CalendarDays },
  ] },
  { label: "My study", items: [
    { label: "My course", to: "/me/course", icon: GraduationCap },
    { label: "Enrolment", to: "/me/enrolment", icon: ClipboardList },
    { label: "Timetable", to: "/me/timetable", icon: CalendarRange },
    { label: "Results", to: "/me/results", icon: Award },
    { label: "Assessments", to: "/me/assessments", icon: FileCheck2 },
  ] },
  { label: "My records", items: [
    { label: "My details", to: "/me/details", icon: UserRound },
    { label: "Fees and payments", to: "/me/fees", icon: Wallet },
    { label: "Forms and requests", to: "/me/forms", icon: FileText },
    { label: "Documents", to: "/me/documents", icon: FolderOpen },
  ] },
  { label: "Campus life", items: [
    { label: "Events", to: "/me/events", icon: PartyPopper },
    { label: "Communities", to: "/me/communities", icon: Users },
    { label: "Directory", to: "/me/directory", icon: Contact },
    { label: "Study spaces", to: "/me/study-spaces", icon: DoorOpen },
  ] },
  { label: "Support", items: [
    { label: "Ask MIHE", action: "ask", icon: MessageSquare },
    { label: "Services and tools", to: "/me/services", icon: Wrench },
    { label: "Help and IT faults", to: "/me/help", icon: LifeBuoy },
    { label: "Guides", to: "/me/guides", icon: BookOpen },
    { label: "Wellbeing", to: "/me/wellbeing", icon: HeartPulse },
  ] },
];

export type QuickLinkDef = { key: string; label: string; to: string; icon: LucideIcon; external?: boolean };
export const QUICK_LINKS: QuickLinkDef[] = [
  { key: "timetable", label: "My timetable", to: "/me/timetable", icon: CalendarRange },
  { key: "enrol", label: "Enrol or change units", to: "/me/enrolment", icon: ClipboardList },
  { key: "fees", label: "Pay fees", to: "/me/fees", icon: Wallet },
  { key: "results", label: "Results", to: "/me/results", icon: Award },
  { key: "library", label: "Library", to: "/me/study-spaces", icon: BookMarked },
  { key: "lms", label: "LMS", to: "https://lms.mihe.invalid", icon: Laptop, external: true },
  { key: "email", label: "Student email", to: "https://mail.mihe.invalid", icon: Mail, external: true },
  { key: "appointment", label: "Book an appointment", to: "/me/services", icon: CalendarPlus },
];

export const MOBILE_TABS: NavItem[] = [
  { label: "Home", to: "/me", icon: LayoutDashboard, exact: true },
  { label: "Study", to: "/me/course", icon: GraduationCap },
  { label: "Calendar", to: "/me/calendar", icon: CalendarDays },
  { label: "Fees", to: "/me/fees", icon: Wallet },
];

export type WidgetDef = { id: string; name: string; description: string; icon: LucideIcon; required: boolean; size: WidgetSize };
export const WIDGETS: WidgetDef[] = [
  { id: "this_week", name: "This week", description: "Your classes day by day, with an empty state for quiet days.", icon: CalendarDays, required: true, size: "sm" },
  { id: "my_units", name: "My units", description: "Enrolled units, marks so far and the next assessment in each.", icon: GraduationCap, required: true, size: "sm" },
  { id: "deadlines", name: "Deadlines", description: "Everything due in the next 14 days, with weightings.", icon: AlarmClock, required: false, size: "sm" },
  { id: "tasks", name: "My tasks", description: "Mandatory items and personal to-dos in one checklist.", icon: ListChecks, required: false, size: "sm" },
  { id: "fees", name: "Fees", description: "What's outstanding, what's overdue and the next instalment.", icon: Wallet, required: false, size: "sm" },
  { id: "announcements", name: "Announcements", description: "The latest notices from MIHE, your units and communities.", icon: Megaphone, required: false, size: "sm" },
  { id: "results", name: "Results snapshot", description: "Last period's grades and your GPA trend.", icon: Award, required: false, size: "sm" },
  { id: "study_spaces", name: "Study spaces", description: "Live room availability on both campuses.", icon: DoorOpen, required: false, size: "sm" },
  { id: "events", name: "Events for you", description: "What's coming up on campus, with RSVP.", icon: PartyPopper, required: false, size: "sm" },
  { id: "communities", name: "Communities", description: "Your groups and suggested communities to join.", icon: Users, required: false, size: "sm" },
  { id: "wellbeing", name: "Wellbeing check-in", description: "A private one-tap mood check with support suggestions.", icon: HeartPulse, required: false, size: "sm" },
  { id: "digital_id", name: "Digital ID", description: "Your student card, ready to show on campus.", icon: Contact, required: false, size: "md" },
  { id: "ask_mihe", name: "Ask MIHE", description: "Ask about your own units, fees and dates in plain words.", icon: MessageSquare, required: false, size: "md" },
];
export const WIDGET_MAP = Object.fromEntries(WIDGETS.map((w) => [w.id, w])) as Record<string, WidgetDef>;
export const DEFAULT_LAYOUT: WidgetLayoutItem[] = WIDGETS.map((w, i) => ({ widget: w.id, order: i, size: w.size, hidden: false }));
export const SIZE_CLASS: Record<WidgetSize, string> = { sm: "", md: "md:col-span-2", lg: "md:col-span-2 xl:col-span-3" };
export const NEXT_SIZE: Record<WidgetSize, WidgetSize> = { sm: "md", md: "lg", lg: "sm" };
export const SIZE_LABEL: Record<WidgetSize, string> = { sm: "1 × 1", md: "2 × 1", lg: "3 × 1" };

/** Fill in widgets a saved layout doesn't mention, keep the saved order, and renumber. */
export function normaliseLayout(rows: WidgetLayoutItem[] = []) {
  const byId = new Map(rows.map((r) => [r.widget, r]));
  return WIDGETS.map((w, i) => {
    const existing = byId.get(w.id);
    return { widget: w.id, order: existing?.order ?? 100 + i, size: existing?.size || w.size, hidden: w.required ? false : existing?.hidden ?? false };
  }).sort((a, b) => a.order - b.order).map((r, i) => ({ ...r, order: i }));
}
