import { requirePermission } from "@/lib/auth/session";
import AnnouncementsPage from "@/components/my/pages/announcements";

export const metadata = { title: "Announcements · My MIHE" };

export default async function Route() {
  await requirePermission("self.portal");
  return <AnnouncementsPage />;
}
