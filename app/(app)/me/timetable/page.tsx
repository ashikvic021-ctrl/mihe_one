import { requirePermission } from "@/lib/auth/session";
import TimetablePage from "@/components/my/pages/timetable";

export const metadata = { title: "Timetable · My MIHE" };

export default async function Route() {
  await requirePermission("self.portal");
  return <TimetablePage />;
}
