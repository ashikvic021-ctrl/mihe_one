import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { KeyRound } from "lucide-react";
import { demoSignInEnabled, getUser } from "@/lib/auth/session";
import { rows } from "@/lib/db";
import { ROLES, isRole } from "@/lib/auth/permissions";
import { signIn } from "@/app/actions";
import { Logo } from "@/components/shell";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getUser()) redirect("/");
  const users = await rows<{ id: string; full_name: string; title: string; role: string }>(`select id, full_name, title, role from users where is_active order by role = 'student', full_name`);
  const demo = demoSignInEnabled();
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-navy p-12 text-white lg:flex">
        <div className="flex items-center gap-3"><Logo /><span className="text-sm font-semibold tracking-wide">MIHE ONE</span></div>
        <div className="max-w-lg">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4cc7c5]">Melbourne Institute of Higher Education</p>
          <h1 className="mt-4 text-4xl font-semibold leading-tight tracking-tight">The intelligent institutional operating system.</h1>
          <p className="mt-4 text-white/70">One identity. One operational interface. Connected records. One automation engine. One institutional intelligence layer.</p>
          <ul className="mt-8 grid grid-cols-2 gap-3 text-sm text-white/80">
            {["Executive Command Centre", "MIHE Connect service desk", "Student 360", "MIHE Automate", "Compliance & risk", "Maker-checker approvals"].map((x) => (
              <li key={x} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">{x}</li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-white/40">Stage 1 foundation · synthetic demonstration data</p>
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full border border-white/5" aria-hidden />
        <div className="pointer-events-none absolute -right-8 -top-8 size-64 rounded-full border border-[#0d8b8b]/30" aria-hidden />
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <h2 className="text-xl font-semibold text-ink">Sign in to MIHE ONE</h2>
          <button disabled className="mt-5 flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-line-strong bg-surface text-sm text-ink-3" title="Connects to Microsoft Entra ID in production">
            <KeyRound className="size-4" /> Institutional single sign-on (configured at deployment)
          </button>
          {demo ? (
            <>
              <p className="mt-6 text-xs font-medium uppercase tracking-wider text-ink-3">Demonstration personas</p>
              <p className="mt-1 text-sm text-ink-3">Each persona sees only what their role permits. All people and records are fictional.</p>
              <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
                {users.map((u) => (
                  <li key={u.id}>
                    <form action={signIn}>
                      <input type="hidden" name="userId" value={u.id} />
                      <button className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-surface-2" data-testid={`persona-${u.id}`}>
                        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-semibold text-navy dark:text-ink">{u.full_name.replace("Dr ", "").split(" ").map((p) => p[0]).join("").slice(0, 2)}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-ink">{u.full_name}</span>
                          <span className="block truncate text-xs text-ink-3">{u.title}</span>
                        </span>
                        <span className="text-[11px] text-teal">{isRole(u.role) ? ROLES[u.role].workspace : u.role}</span>
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-6 text-sm text-ink-3">Demo sign-in is disabled in this environment.</p>
          )}
        </div>
      </div>
    </div>
  );
}
