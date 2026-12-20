import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ArrowRight, KeyRound } from "lucide-react";
import { demoSignInEnabled, getUser } from "@/lib/auth/session";
import { rows } from "@/lib/db";
import { ROLES, isRole } from "@/lib/auth/permissions";
import { signIn } from "@/app/actions";
import { Mark } from "@/components/shell";

export const metadata: Metadata = { title: "Sign in" };

const MODULES = [
  ["Admissions", "Applications from enquiry to enrolment"],
  ["Students", "Records, standing and progression"],
  ["Service desk", "Requests, cases and service levels"],
  ["Finance", "Invoices, payments and refunds"],
  ["Campus", "Assets, spaces and work orders"],
  ["Compliance", "Obligations, risks and evidence"],
  ["Automation", "Governed workflows with approvals"],
  ["Intelligence", "Answers drawn from governed records"],
] as const;

type Persona = { id: string; full_name: string; title: string; role: string };

export default async function LoginPage() {
  if (await getUser()) redirect("/");
  const users = await rows<Persona>(`select id, full_name, title, role from users where is_active order by role = 'student', full_name`);
  const demo = demoSignInEnabled();

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <header className="flex h-14 items-center justify-between border-b border-line px-6 lg:px-10">
        <span className="flex items-center gap-2.5"><Mark size={22} /><span className="text-[14px] font-semibold tracking-[-0.01em] text-ink">MIHE ONE</span></span>
        <span className="hidden text-[13px] text-ink-3 sm:block">Melbourne Institute of Higher Education</span>
      </header>

      <div className="grid flex-1 grid-cols-1 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <section className="order-2 border-t border-line px-6 py-10 lg:order-1 lg:border-r lg:border-t-0 lg:px-10 lg:py-14" aria-labelledby="about">
          <p id="about" className="max-w-[560px] text-[32px] font-semibold leading-[1.15] tracking-[-0.025em] text-ink lg:text-[38px]">
            One system of record for the whole institute.
          </p>
          <p className="mt-4 max-w-[480px] text-[14.5px] leading-relaxed text-ink-3">
            Every module reads and writes the same governed records. Access follows your role, every change is audited, and people approve the decisions that matter.
          </p>

          <ol className="mt-10 grid max-w-[720px] grid-cols-1 border-t border-line sm:grid-cols-2 sm:gap-x-10">
            {MODULES.map(([name, line], i) => (
              <li key={name} className="grid grid-cols-[32px_minmax(0,1fr)] items-baseline border-b border-line py-3">
                <span className="text-[12px] tabular text-ink-4">{String(i + 1).padStart(2, "0")}</span>
                <span className="min-w-0">
                  <span className="block text-[14px] font-medium text-ink">{name}</span>
                  <span className="block truncate text-[12.5px] text-ink-3">{line}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <main className="order-1 px-6 py-10 lg:order-2 lg:px-10 lg:py-14">
          <div className="w-full max-w-[440px]">
            <h1 className="text-[20px] font-semibold tracking-[-0.015em] text-ink">Sign in</h1>
            <button disabled className="mt-5 flex h-9 w-full items-center justify-center gap-2 rounded-md border border-line-strong bg-surface text-[13px] text-ink-3" title="Connects to Microsoft Entra ID in production">
              <KeyRound className="size-3.5" aria-hidden /> Institutional single sign-on · configured at deployment
            </button>

            {demo ? (
              <section className="mt-9" aria-labelledby="personas">
                <div className="flex items-baseline justify-between border-b border-line pb-2">
                  <h2 id="personas" className="text-[13px] font-semibold text-ink">Demonstration personas</h2>
                  <span className="text-[12px] text-ink-4">Fictional · synthetic data</span>
                </div>
                <ul>
                  {users.map((u) => (
                    <li key={u.id} className="border-b border-line">
                      <form action={signIn}>
                        <input type="hidden" name="userId" value={u.id} />
                        <button className="group grid w-full grid-cols-[minmax(0,1fr)_auto_14px] items-center gap-4 py-2.5 text-left" data-testid={`persona-${u.id}`}>
                          <span className="min-w-0">
                            <span className="block truncate text-[13.5px] font-medium text-ink group-hover:text-teal-strong">{u.full_name}</span>
                            <span className="block truncate text-[12.5px] text-ink-3">{u.title}</span>
                          </span>
                          <span className="text-[12.5px] text-ink-4">{isRole(u.role) ? ROLES[u.role].workspace : u.role}</span>
                          <ArrowRight className="size-3.5 text-ink-5 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-strong" aria-hidden />
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-[12.5px] text-ink-3">Each persona sees only what their role permits.</p>
              </section>
            ) : (
              <p className="mt-6 text-[13.5px] text-ink-3">Demo sign-in is disabled in this environment.</p>
            )}
          </div>
        </main>
      </div>

      <footer className="flex h-11 items-center justify-between border-t border-line px-6 text-[12px] text-ink-4 lg:px-10">
        <span>Stage 1 · no live MIHE systems connected</span>
        <span className="hidden sm:block">Synthetic demonstration data</span>
      </footer>
    </div>
  );
}
