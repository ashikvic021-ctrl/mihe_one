import { requireUser } from "@/lib/auth/session";
import { listNotifications } from "@/lib/services/work";
import { Badge, Card, Empty, PageHeader } from "@/components/ui";
import { markAllReadAction } from "@/app/actions";
import { relative } from "@/lib/format";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requireUser();
  const list = await listNotifications(user);
  return (
    <>
      <PageHeader title="Notifications" description="In-app notifications. Email and SMS are simulated in this stage — nothing is sent outside MIHE ONE."
        actions={<form action={markAllReadAction}><button className="text-sm font-medium text-teal">Mark all as read</button></form>} />
      <Card>
        {list.length === 0 ? <Empty title="No notifications" /> : (
          <ul className="divide-y divide-line">
            {list.map((n) => (
              <li key={n.id} className="flex items-start gap-3 px-5 py-3">
                <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read_at ? "bg-transparent" : "bg-teal"}`} aria-label={n.read_at ? "Read" : "Unread"} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ink">{n.title}</p>
                  <p className="text-sm text-ink-3">{n.body}</p>
                </div>
                <div className="text-right">
                  {n.channel !== "in_app" && <Badge>{n.channel.replace("_simulated", " (simulated)")}</Badge>}
                  <p className="mt-1 text-xs text-ink-3">{relative(n.created_at)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
