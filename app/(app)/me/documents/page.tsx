import { requirePermission } from "@/lib/auth/session";
import DocumentsPage from "@/components/my/pages/documents";

export const metadata = { title: "Documents · My MIHE" };

export default async function Route() {
  await requirePermission("self.portal");
  return <DocumentsPage />;
}
