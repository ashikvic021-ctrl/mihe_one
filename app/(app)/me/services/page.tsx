import { requirePermission } from "@/lib/auth/session";
import ServicesPage from "@/components/my/pages/services";

export const metadata = { title: "Services and tools · My MIHE" };

export default async function Route() {
  await requirePermission("self.portal");
  return <ServicesPage />;
}
