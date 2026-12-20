import { requirePermission } from "@/lib/auth/session";
import FeesPage from "@/components/my/pages/fees";

export const metadata = { title: "Fees and payments · My MIHE" };

export default async function Route() {
  await requirePermission("self.portal");
  return <FeesPage />;
}
