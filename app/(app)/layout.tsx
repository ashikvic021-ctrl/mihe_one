import { requireUser } from "@/lib/auth/session";
import { navFor } from "@/lib/nav";
import { counts } from "@/lib/services/work";
import { Shell } from "@/components/shell";
import { examples } from "@/lib/services/intelligence";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const c = await counts(user);
  return (
    <Shell user={{ full_name: user.full_name, title: user.title, roleLabel: user.roleLabel, workspace: user.workspace, role: user.role, permissions: [...user.permissions] }} examples={user.role === "student" ? [] : examples(user)} nav={navFor(user.role, user.permissions)} counts={c}>
      {children}
    </Shell>
  );
}
