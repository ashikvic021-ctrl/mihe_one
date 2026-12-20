import { redirect } from "next/navigation";
import { Pin } from "lucide-react";
import { requirePermission } from "@/lib/auth/session";
import { getPortal } from "@/lib/services/portal";
import { ActionForm, Submit } from "@/components/action-form";
import { readAnnouncementsAction } from "@/app/actions";
import { PageHeader, Tabs, cx, panelClass } from "@/components/ui";
import { Chip } from "@/components/portal";
import { day, relative } from "@/lib/format";

export const metadata = { title: "Announcements · My MIHE" };

export default async function News({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const user = await requirePermission("self.portal");
  if (!user.student_id) redirect("/");
  const { show = "all" } = await searchParams;
  const p = await getPortal(user);
  const list = show === "unread" ? p.announcements.filter((a) => !a.read) : p.announcements;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader eyebrow="My MIHE" title="Announcements" description="News from MIHE, Registry and your units."
        actions={p.stats.unread > 0 ? <ActionForm action={readAnnouncementsAction}><Submit size="sm" variant="secondary">Mark all as read</Submit></ActionForm> : undefined} />
      <Tabs className="mb-4" current={show} items={[
        { key: "all", label: "All", href: "/me/news", count: p.announcements.length },
        { key: "unread", label: "Unread", href: "/me/news?show=unread", count: p.stats.unread },
      ]} />
      {list.length === 0 ? <p className="text-[14px] text-ink-3">No unread announcements.</p> : (
        <ul className="space-y-3">
          {list.map((a, i) => (
            <li key={a.id} id={a.id} className={cx(panelClass, "animate-rise scroll-mt-24 p-5", !a.read && "border-l-4 border-l-teal")} style={{ ["--i" as string]: i }}>
              <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-ink-3">
                {a.pinned && <span className="inline-flex items-center gap-1 font-medium text-teal"><Pin className="size-3.5" aria-hidden />Pinned</span>}
                <Chip>{a.source}</Chip>
                {a.important && <Chip tone="important">Important</Chip>}
                {!a.read && <Chip tone="info">Unread</Chip>}
                <span title={day(a.published_at)}>{relative(a.published_at)}</span>
              </div>
              <h2 className={cx("mt-2 text-[16.5px]", a.read ? "font-medium text-ink" : "font-semibold text-ink")}>{a.title}</h2>
              <p className="mt-1 text-[14.5px] leading-relaxed text-ink-2">{a.body}</p>
              {!a.read && (
                <ActionForm action={readAnnouncementsAction} className="mt-3">
                  <input type="hidden" name="id" value={a.id} />
                  <Submit size="sm" variant="ghost">Mark as read</Submit>
                </ActionForm>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
