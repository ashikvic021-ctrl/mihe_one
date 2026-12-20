import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ChevronRight, KeyRound } from "lucide-react";
import { demoSignInEnabled, getUser } from "@/lib/auth/session";
import { rows } from "@/lib/db";
import { ROLES, isRole } from "@/lib/auth/permissions";
import { signIn } from "@/app/actions";
import { Mark } from "@/components/shell";
import { initials } from "@/components/ui";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getUser()) redirect("/");
  const users = await rows<{ id: string; full_name: string; title: string; role: string }>(`select id, full_name, title, role from users where is_active order by role = 'student', full_name`);
  const demo = demoSignInEnabled();
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="relative hidden flex-col justify-between bg-[#0e2140] px-14 py-12 text-white lg:flex">
        <div className="flex items-center gap-3"><Mark size={32} onNavy /><span className="text-[16px] font-semibold tracking-[0.02em]">MIHE ONE</span></div>
        <div className="max-w-md">
          <p className="text-[14px] text-white/60">Melbourne Institute of Higher Education</p>
          <p className="mt-3 text-[32px] font-semibold leading-[1.2] tracking-[-0.02em]">The institutional operating system.</p>
          <div className="mt-8 h-px w-12 bg-[#4f8ff7]" aria-hidden />
          <p className="mt-8 text-[15px] leading-relaxed text-white/70">Admissions, students, services, finance, campus, compliance and automation, on one set of governed records.</p>
        </div>
        <p className="text-xs text-white/40">Stage 1 · synthetic demonstration data · no live MIHE systems connected</p>
      </div>

      <main className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-[400px]">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden"><Mark /><span className="text-[15px] font-semibold">MIHE ONE</span></div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em] text-ink">Sign in</h1>
          <button disabled className="mt-5 flex h-9 w-full items-center justify-center gap-2 rounded-md border border-line-strong bg-surface text-[14px] text-ink-3" title="Connects to Microsoft Entra ID in production">
            <KeyRound className="size-4" /> Institutional single sign-on (configured at deployment)
          </button>
          {demo ? (
            <>
              <div className="mt-8 flex items-baseline justify-between"><p className="text-[14px] font-medium text-ink">Demonstration personas</p><p className="text-xs text-ink-3">All fictional</p></div>
              <p className="mt-0.5 text-xs text-ink-3">Each sees only what their role permits.</p>
              <ul className="mt-3 divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
                {users.map((u) => (
                  <li key={u.id}>
                    <form action={signIn}>
                      <input type="hidden" name="userId" value={u.id} />
                      <button className="group flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-surface-2" data-testid={`persona-${u.id}`}>
                        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-3 text-[11.5px] font-semibold text-ink-2" aria-hidden>{initials(u.full_name)}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14px] font-medium text-ink">{u.full_name}</span>
                          <span className="block truncate text-xs text-ink-3">{u.title}</span>
                        </span>
                        <span className="shrink-0 text-[12.5px] text-ink-3">{isRole(u.role) ? ROLES[u.role].workspace : u.role}</span>
                        <ChevronRight className="size-3.5 shrink-0 text-ink-5 group-hover:text-ink-2" aria-hidden />
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-6 text-[14px] text-ink-3">Demo sign-in is disabled in this environment.</p>
          )}
        </div>
      </main>
    </div>
  );
}
