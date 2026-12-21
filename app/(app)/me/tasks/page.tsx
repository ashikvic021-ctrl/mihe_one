import { requirePermission } from "@/lib/auth/session";
import TasksPage from "@/components/my/pages/tasks";

export const metadata = { title: "Tasks · My MIHE" };

export default async function Route() {
  await requirePermission("self.portal");
  return <TasksPage />;
}
