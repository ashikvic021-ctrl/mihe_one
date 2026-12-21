import { requirePermission } from "@/lib/auth/session";
import CoursePage from "@/components/my/pages/course";

export const metadata = { title: "My course · My MIHE" };

export default async function Route() {
  await requirePermission("self.portal");
  return <CoursePage />;
}
