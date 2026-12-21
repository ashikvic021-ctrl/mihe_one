import { requirePermission } from "@/lib/auth/session";
import CalendarPage from "@/components/my/pages/calendar";

export const metadata = { title: "Calendar · My MIHE" };

export default async function Route() {
  await requirePermission("self.portal");
  return <CalendarPage />;
}
