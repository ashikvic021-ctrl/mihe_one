import { requirePermission } from "@/lib/auth/session";
import WellbeingPage from "@/components/my/pages/wellbeing";

export const metadata = { title: "Wellbeing · My MIHE" };

export default async function Route() {
  await requirePermission("self.portal");
  return <WellbeingPage />;
}
