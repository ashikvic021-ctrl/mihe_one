import { requireUser } from "@/lib/auth/session";
import { navFor } from "@/lib/nav";
import { counts } from "@/lib/services/work";
import { Shell } from "@/components/shell";
import { examples } from "@/lib/services/intelligence";
import { getMyPortal } from "@/lib/services/my-portal";
import { PortalProvider } from "@/components/my/portal-context";
import { StudentShell } from "@/components/my/shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  // Students get My MIHE: its own shell, with their portal data loaded once here for every page.
  if (user.role === "student" && user.student_id) {
    const data = await getMyPortal(user);
    return (
      <div className="my-mihe">
        <PortalProvider initial={data}>
          <StudentShell>{children}</StudentShell>
        </PortalProvider>
      </div>
    );
  }
  const c = await counts(user);
  return (
    <Shell user={{ full_name: user.full_name, title: user.title, roleLabel: user.roleLabel, workspace: user.workspace, role: user.role, permissions: [...user.permissions] }} examples={examples(user)} nav={navFor(user.role, user.permissions)} counts={c}>
      {children}
    </Shell>
  );
}
