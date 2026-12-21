import { requirePermission } from "@/lib/auth/session";
import ResultsPage from "@/components/my/pages/results";

export const metadata = { title: "Results · My MIHE" };

export default async function Route() {
  await requirePermission("self.portal");
  return <ResultsPage />;
}
