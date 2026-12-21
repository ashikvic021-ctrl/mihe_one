import { requirePermission } from "@/lib/auth/session";
import StudySpacesPage from "@/components/my/pages/study-spaces";

export const metadata = { title: "Study spaces · My MIHE" };

export default async function Route() {
  await requirePermission("self.portal");
  return <StudySpacesPage />;
}
