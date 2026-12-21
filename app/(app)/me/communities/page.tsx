import { requirePermission } from "@/lib/auth/session";
import CommunitiesPage from "@/components/my/pages/communities";

export const metadata = { title: "Communities · My MIHE" };

export default async function Route() {
  await requirePermission("self.portal");
  return <CommunitiesPage />;
}
