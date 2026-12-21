import { requirePermission } from "@/lib/auth/session";
import AskPage from "@/components/my/pages/ask";

export const metadata = { title: "Ask MIHE · My MIHE" };

export default async function Route() {
  await requirePermission("self.portal");
  return <AskPage />;
}
