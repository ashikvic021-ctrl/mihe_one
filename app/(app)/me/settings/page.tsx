import { requirePermission } from "@/lib/auth/session";
import SettingsPage from "@/components/my/pages/settings";

export const metadata = { title: "Settings · My MIHE" };

export default async function Route() {
  await requirePermission("self.portal");
  return <SettingsPage />;
}
