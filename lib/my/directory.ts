import { BookOpen, Briefcase, CalendarPlus, Globe, GraduationCap, HeartPulse, Library, LifeBuoy, MessageSquare, MonitorSmartphone, type LucideIcon } from "lucide-react";

/** Synthetic staff directory, services and guides for My MIHE. No real people or contact details. */
export const PEOPLE = [
  { name: "Dr Priya Raman", role: "Course Director, Information Technology", team: "Faculty", email: "p.raman@mihe.invalid", campus: "Preston", category: "Academic", availability: "Consultation Wed 2–4pm" },
  { name: "Marcus Lee", role: "Lecturer, Database Systems", team: "Faculty", email: "m.lee@mihe.invalid", campus: "Preston", category: "Academic", availability: "Drop-in Thu 1–2pm" },
  { name: "Dr Sofia Alvarez", role: "Lecturer, Networks and Security", team: "Faculty", email: "s.alvarez@mihe.invalid", campus: "City", category: "Academic", availability: "By appointment" },
  { name: "Hannah Okafor", role: "Student Adviser", team: "Student HQ", email: "student.hq@mihe.invalid", campus: "Preston", category: "Support", availability: "Mon–Fri 9am–5pm" },
  { name: "Wei Chen", role: "International Student Support Officer", team: "Student Support", email: "international@mihe.invalid", campus: "Preston", category: "Support", availability: "Mon–Thu 10am–4pm" },
  { name: "Amelia Brooks", role: "Counsellor", team: "Wellbeing", email: "wellbeing@mihe.invalid", campus: "City", category: "Support", availability: "Booked appointments" },
  { name: "Tom Nguyen", role: "Careers Adviser", team: "Careers", email: "careers@mihe.invalid", campus: "Preston", category: "Support", availability: "Tue and Thu" },
  { name: "Rachel Kim", role: "Library Services Coordinator", team: "Library", email: "library@mihe.invalid", campus: "Preston", category: "Service", availability: "Mon–Fri 8.30am–5pm" },
  { name: "Daniel Osei", role: "IT Service Desk Lead", team: "IT", email: "ithelp@mihe.invalid", campus: "Preston", category: "Service", availability: "Mon–Fri 8am–6pm" },
  { name: "Grace Whitmore", role: "Student Association President", team: "Student Association", email: "association@mihe.invalid", campus: "City", category: "Community", availability: "Weekly drop-in" },
];
export type Person = (typeof PEOPLE)[number];

export type Service = { name: string; category: string; description: string; icon: LucideIcon; hours: string; href: string };
export const SERVICES: Service[] = [
  { name: "Learning support", category: "Learning", description: "One-to-one help with academic writing, maths and study skills.", icon: BookOpen, hours: "Mon–Fri, 9am–5pm", href: "/me/services" },
  { name: "Counselling", category: "Wellbeing", description: "Confidential appointments with a qualified counsellor.", icon: HeartPulse, hours: "Mon–Fri, booked", href: "/me/wellbeing" },
  { name: "Careers and employability", category: "Careers", description: "Résumé checks, interview practice and internship listings.", icon: Briefcase, hours: "Tue and Thu", href: "/me/services" },
  { name: "International student support", category: "International", description: "Visa, OSHC and settling-in advice for international students.", icon: Globe, hours: "Mon–Thu, 10am–4pm", href: "/me/services" },
  { name: "IT help", category: "IT", description: "LMS access, Wi-Fi, software and account problems.", icon: MonitorSmartphone, hours: "Mon–Fri, 8am–6pm", href: "/me/help" },
  { name: "Library", category: "Learning", description: "Collections, databases, referencing help and study rooms.", icon: Library, hours: "Mon–Fri, 8.30am–8pm", href: "/me/study-spaces" },
  { name: "Student HQ", category: "Admin", description: "Enrolment, fees, forms, documents and ID cards.", icon: LifeBuoy, hours: "Mon–Fri, 9am–5pm", href: "/me/forms" },
  { name: "Course advice", category: "Learning", description: "Plan your course and choose electives with an adviser.", icon: GraduationCap, hours: "Mon–Fri, booked", href: "/me/course" },
  { name: "Ask MIHE", category: "Support", description: "Answers about your own units, fees and dates, any time.", icon: MessageSquare, hours: "Always on", href: "/me/ask" },
  { name: "Book an appointment", category: "Support", description: "Book a 20 minute slot with any student service.", icon: CalendarPlus, hours: "Mon–Fri", href: "/me/services" },
];

export const GUIDES = [
  { title: "How to enrol in your next study period", summary: "Pick units, check prerequisites and confirm your timetable before the enrolment deadline.", category: "Enrolment", minutes: 4,
    steps: ["Open My course to check which units are available in the next period.", "Choose up to four units, keeping an eye on prerequisites and load.", "Preview your timetable for clashes before you confirm.", "Confirm your enrolment and check the census date for your units."] },
  { title: "Understanding census dates and withdrawal", summary: "What changes on the census date, and what withdrawing means for your record and fees.", category: "Enrolment", minutes: 3,
    steps: ["Before the census date, a withdrawal removes the unit from your record and adjusts your fees.", "After census and before the last withdrawal date, the unit shows as withdrawn without fail.", "After the last withdrawal date, you stay enrolled and receive a grade."] },
  { title: "How your GPA is calculated", summary: "Grade points, weighted by credit points, across every completed unit.", category: "Results", minutes: 2,
    steps: ["Each grade carries points: HD 7, D 6, C 5, P 4, N 0.", "Multiply each unit's points by its credit points, then divide by total credit points.", "Units withdrawn before the census date are not included."] },
  { title: "Requesting special consideration", summary: "If illness or another serious circumstance affects an assessment.", category: "Assessments", minutes: 3,
    steps: ["Submit the special consideration form as soon as you can, with supporting documents.", "Student Administration reviews your request within five business days.", "If more information is needed, a task appears on your dashboard."] },
  { title: "Accessibility at MIHE", summary: "Our accessibility statement, adjustments and how to request support.", category: "Support", minutes: 2,
    steps: ["My MIHE targets WCAG 2.2 AA: keyboard access, visible focus and 4.5:1 contrast.", "Adjustments for assessments are arranged through Disability Support.", "Report an accessibility barrier through the feedback form."] },
  { title: "Privacy: what MIHE collects and why", summary: "How your information is used, who can see it and how to change your preferences.", category: "Support", minutes: 3,
    steps: ["Your record is used to administer your enrolment, fees and support services.", "You choose who can see your profile and message you in Account settings.", "You can request a copy of your record through Student HQ."] },
];
