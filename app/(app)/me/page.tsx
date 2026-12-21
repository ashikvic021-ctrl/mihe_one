import { requirePermission } from "@/lib/auth/session";
import Dashboard from "@/components/my/dashboard/index";

export const metadata = { title: "Dashboard · My MIHE" };

export default async function Route() {
  await requirePermission("self.portal");
  return <Dashboard />;
}
