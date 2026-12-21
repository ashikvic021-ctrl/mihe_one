import { requirePermission } from "@/lib/auth/session";
import EventsPage from "@/components/my/pages/events";

export const metadata = { title: "Events · My MIHE" };

export default async function Route() {
  await requirePermission("self.portal");
  return <EventsPage />;
}
