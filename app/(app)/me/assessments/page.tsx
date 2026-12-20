import { requirePermission } from "@/lib/auth/session";
import AssessmentsPage from "@/components/my/pages/assessments";

export const metadata = { title: "Assessments · My MIHE" };

export default async function Route() {
  await requirePermission("self.portal");
  return <AssessmentsPage />;
}
