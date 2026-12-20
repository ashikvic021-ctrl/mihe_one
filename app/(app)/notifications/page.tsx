import { requireUser } from "@/lib/auth/session";
import { listNotifications } from "@/lib/services/work";
import { Empty, PageHeader, cx, buttonClass } from "@/components/ui";
import { markAllReadAction } from "@/app/actions";
import { relative, when } from "@/lib/format";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requireUser();
  const list = await listNotifications(user);
  const unread = list.filter((n) => !n.read_at).length;
  return (
    <div className="max-w-3xl">
      <PageHeader title="Notifications" meta={<span>{unread ? `${unread} unread` : "All caught up"} · email and SMS are simulated in this stage</span>}
        actions={unread > 0 && <form action={markAllReadAction}><button className={buttonClass("secondary")}>Mark all as read</button></form>} />
      {list.length === 0 ? <Empty title="No notifications" /> : (
        <ul className="divide-y divide-line rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)] px-5">
          {list.map((n) => (
            <li key={n.id} className={cx("flex items-start gap-3 py-3.5", !n.read_at && "")}>
              <span className={cx("mt-[7px] size-1.5 shrink-0 rounded-full", n.read_at ? "bg-transparent" : "bg-teal")} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className={cx("text-[13.5px] text-ink", !n.read_at && "font-medium")}>{n.title}<span className="sr-only">{n.read_at ? " (read)" : " (unread)"}</span></p>
                <p className="mt-0.5 text-[13px] text-ink-3">{n.body}</p>
              </div>
              <div className="shrink-0 text-right text-xs text-ink-3">
                <p title={when(n.created_at)}>{relative(n.created_at)}</p>
                {n.channel !== "in_app" && <p className="mt-0.5 text-ink-4">{n.channel.replace("_simulated", " · simulated")}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
