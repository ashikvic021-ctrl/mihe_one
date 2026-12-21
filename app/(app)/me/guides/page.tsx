import { requirePermission } from "@/lib/auth/session";
import GuidesPage from "@/components/my/pages/guides";

export const metadata = { title: "Guides · My MIHE" };

export default async function Route() {
  await requirePermission("self.portal");
  return <GuidesPage />;
}
