import { requirePermission } from "@/lib/auth/session";
import EnrolmentPage from "@/components/my/pages/enrolment";

export const metadata = { title: "Enrolment · My MIHE" };

export default async function Route() {
  await requirePermission("self.portal");
  return <EnrolmentPage />;
}
