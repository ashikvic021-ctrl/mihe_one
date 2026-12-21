import { requirePermission } from "@/lib/auth/session";
import FormsPage from "@/components/my/pages/forms";

export const metadata = { title: "Forms and requests · My MIHE" };

export default async function Route() {
  await requirePermission("self.portal");
  return <FormsPage />;
}
