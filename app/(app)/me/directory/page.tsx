import { requirePermission } from "@/lib/auth/session";
import DirectoryPage from "@/components/my/pages/directory";

export const metadata = { title: "Directory · My MIHE" };

export default async function Route() {
  await requirePermission("self.portal");
  return <DirectoryPage />;
}
