import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, Building2, GraduationCap, KeyRound, LifeBuoy, ScrollText, ShieldCheck, Sparkles, UserCheck, UserPlus, Wallet, Workflow } from "lucide-react";
import { demoSignInEnabled, getUser, websiteUrl } from "@/lib/auth/session";
import { rows } from "@/lib/db";
import { ROLES, isRole } from "@/lib/auth/permissions";
import { signIn } from "@/app/actions";
import { Mark } from "@/components/shell";
import { cx, initials } from "@/components/ui";

export const metadata: Metadata = { title: "Sign in" };

const MODULES = [
  { icon: UserPlus, label: "Admissions" },
  { icon: GraduationCap, label: "Students" },
  { icon: LifeBuoy, label: "Service desk" },
  { icon: Wallet, label: "Finance" },
  { icon: Building2, label: "Campus" },
  { icon: ShieldCheck, label: "Compliance" },
  { icon: Workflow, label: "Automation" },
  { icon: Sparkles, label: "Intelligence" },
];

const PRINCIPLES = [
  { icon: ShieldCheck, label: "Role-based access on every page and action" },
  { icon: ScrollText, label: "Every change written to the audit trail" },
  { icon: UserCheck, label: "People approve high-impact decisions, not AI" },
];

const AVATAR: Record<string, string> = {
  executive: "bg-[#0e2140] text-white",
  operations_manager: "bg-[#0e2140] text-white",
  student: "bg-good-bg text-good",
  finance_officer: "bg-warn-bg text-warn-ink",
  compliance_officer: "bg-warn-bg text-warn-ink",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ from?: string | string[] }> }) {
  if (await getUser()) redirect("/");
  const fromWebsite = (await searchParams).from === "website";
  const website = websiteUrl();
  const users = await rows<{ id: string; full_name: string; title: string; role: string }>(`select id, full_name, title, role from users where is_active order by role = 'student', full_name`);
  const demo = demoSignInEnabled();
  const staff = users.filter((u) => u.role !== "student");
  const students = users.filter((u) => u.role === "student");

  return (
    <div className="grid min-h-screen grid-cols-[minmax(0,1fr)] bg-bg lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)]">
      <div className="login-hero relative hidden overflow-hidden px-12 py-10 text-white lg:flex lg:flex-col xl:px-16">
        <div className="engrave pointer-events-none absolute inset-0 opacity-70" aria-hidden />
        <div className="drift pointer-events-none absolute -left-32 top-1/4 h-[34rem] w-[34rem] rounded-full bg-[#1f5fd6]/35 blur-[110px]" aria-hidden />
        <div className="pointer-events-none absolute -right-24 -top-24 h-[26rem] w-[26rem] rounded-full bg-[#2f72ee]/20 blur-[100px]" aria-hidden />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#081527] to-transparent" aria-hidden />
        <div className="relative flex items-center gap-3">
          <Mark size={36} onNavy />
          <span className="leading-tight">
            <span className="block text-[17px] font-bold tracking-[0.01em]">MIHE ONE</span>
            <span className="block text-[13px] text-white/60">Melbourne Institute of Higher Education</span>
          </span>
        </div>

        <div className="relative my-auto max-w-[520px] py-12">
          <p className="eyebrow animate-rise flex items-center gap-3 text-[#8fb0ef]"><span className="h-px w-8 bg-[#8fb0ef]/50" aria-hidden />Institutional operating system</p>
          <p className="display animate-rise mt-7 text-[48px] xl:text-[60px]" style={{ "--i": 1 } as CSSProperties}>
            Run the whole<br />institute <span className="text-[#8fb0ef]">from<br />one place.</span>
          </p>
          <p className="animate-rise mt-7 max-w-[440px] text-[16px] leading-relaxed text-white/60" style={{ "--i": 2 } as CSSProperties}>
            Admissions, students, services, finance, campus, compliance and automation on one set of governed records.
          </p>

          <ul className="stagger mt-10 grid grid-cols-4 gap-2.5" aria-label="Modules">
            {MODULES.map(({ icon: Icon, label }) => (
              <li key={label} className="flex flex-col items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] p-3.5 backdrop-blur-sm transition-colors hover:border-white/25 hover:bg-white/[0.08]">
                <span className="grid size-8 place-items-center rounded-lg bg-[#1f5fd6]/90 text-white shadow-[0_6px_16px_-6px_rgb(31_95_214/0.9)]"><Icon className="size-4" aria-hidden /></span>
                <span className="text-[13px] font-medium text-white/85">{label}</span>
              </li>
            ))}
          </ul>

          <ul className="mt-10 space-y-3">
            {PRINCIPLES.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-3 text-[14px] text-white/75">
                <Icon className="size-4 shrink-0 text-[#8fb6f8]" aria-hidden />{label}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-[13px] text-white/45">Stage 1 · synthetic demonstration data · no live MIHE systems connected</p>
      </div>

      <main className="flex items-start justify-center px-5 py-10 sm:items-center sm:py-14">
        <div className="animate-page w-full max-w-[520px]">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <Mark size={36} />
            <span className="leading-tight"><span className="block text-[17px] font-bold text-ink">MIHE ONE</span><span className="block text-[13px] text-ink-3">Melbourne Institute of Higher Education</span></span>
          </div>

          <a href={`${website}/contact#staff-access`} className="mb-8 inline-flex items-center gap-1.5 text-[14px] font-medium text-ink-3 hover:text-ink" data-testid="back-to-website">
            <ArrowLeft className="size-4" aria-hidden />{fromWebsite ? "Back to the MIHE website" : "MIHE website"}
          </a>

          <p className="eyebrow flex items-center gap-2 text-teal-strong"><ShieldCheck className="size-3.5" aria-hidden />Secure access</p>
          <h1 className="display mt-5 text-[38px] text-ink">Sign in to MIHE ONE</h1>
          <p className="mt-3 text-[15.5px] leading-relaxed text-ink-3">Your access is set by your role. Every page and action checks it.</p>

          <div className="mt-8 rounded-xl border border-line bg-surface p-1.5 shadow-quiet">
            <button disabled className="flex h-12 w-full items-center gap-3 rounded-lg px-3.5 text-left text-[15px] text-ink-3" title="Connects to Microsoft Entra ID in production">
              <span className="grid size-8 place-items-center rounded-md bg-surface-2 text-ink-3"><KeyRound className="size-4" aria-hidden /></span>
              <span className="flex-1"><span className="block font-medium text-ink-2">Institutional single sign-on</span><span className="block text-[13px]">Configured at deployment</span></span>
            </button>
          </div>

          {demo ? (
            <>
              <div className="my-8 flex items-center gap-3 text-[13px] text-ink-3" role="presentation">
                <span className="h-px flex-1 bg-line" /> or explore with a demonstration persona <span className="h-px flex-1 bg-line" />
              </div>
              <PersonaGroup title="Staff" note="Each sees only what their role permits" users={staff} />
              {students.length > 0 && <PersonaGroup title="Students" users={students} className="mt-6" />}
              <p className="mt-6 text-[13px] text-ink-3">All personas and records are fictional.</p>
            </>
          ) : (
            <p className="mt-6 text-[15px] text-ink-3">Demo sign-in is disabled in this environment.</p>
          )}
        </div>
      </main>
    </div>
  );
}

function PersonaGroup({ title, note, users, className }: { title: string; note?: string; users: { id: string; full_name: string; title: string; role: string }[]; className?: string }) {
  return (
    <section className={className} aria-label={title}>
      <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-x-3"><h2 className="eyebrow text-ink-4">{title}</h2>{note && <p className="text-[13px] text-ink-3">{note}</p>}</div>
      <ul className="stagger grid grid-cols-1 gap-2 sm:grid-cols-2">
        {users.map((u) => (
          <li key={u.id}>
            <form action={signIn}>
              <input type="hidden" name="userId" value={u.id} />
              <button className="lift group flex w-full items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5 text-left shadow-quiet" data-testid={`persona-${u.id}`}>
                <span className={cx("grid size-9 shrink-0 place-items-center rounded-full text-[12.5px] font-semibold", AVATAR[u.role] ?? "bg-teal-soft text-teal-strong")} aria-hidden>{initials(u.full_name)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14.5px] font-semibold text-ink">{u.full_name}</span>
                  <span className="block truncate text-[13px] text-ink-3">{isRole(u.role) ? ROLES[u.role].workspace : u.role} · {u.title}</span>
                </span>
                <ArrowRight className="size-4 shrink-0 -translate-x-1 text-ink-5 opacity-0 transition-all group-hover:translate-x-0 group-hover:text-teal-strong group-hover:opacity-100" aria-hidden />
              </button>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}
