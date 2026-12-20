import { requirePermission } from "@/lib/auth/session";
import TodayPage from "@/components/my/pages/today";

export const metadata = { title: "Today · My MIHE" };

export default async function Route() {
  await requirePermission("self.portal");
  return <TodayPage />;
}
