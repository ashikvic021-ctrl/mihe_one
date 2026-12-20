import { redirect } from "next/navigation";
import { MapPin } from "lucide-react";
import { requirePermission } from "@/lib/auth/session";
import { getPortal } from "@/lib/services/portal";
import { ActionForm, Submit } from "@/components/action-form";
import { rsvpAction } from "@/app/actions";
import { PageHeader, cx, panelClass } from "@/components/ui";
import { Meter } from "@/components/charts";
import { Chip } from "@/components/portal";

export const metadata = { title: "Events · My MIHE" };

const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleString("en-AU", { ...o, timeZone: "Australia/Melbourne" });

export default async function Events() {
  const user = await requirePermission("self.portal");
  if (!user.student_id) redirect("/");
  const p = await getPortal(user);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader eyebrow="Campus life" title="Events" description="Workshops, careers, clubs and community events. RSVP to save your spot." />
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {p.events.map((e, i) => {
          const full = e.going >= e.capacity && !e.mine;
          return (
            <li key={e.id} className={cx(panelClass, "animate-rise flex flex-col p-5")} style={{ ["--i" as string]: i }}>
              <div className="flex items-start gap-3">
                <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-navy text-center leading-none text-white">
                  <span><span className="block text-[11px] uppercase text-white/70">{fmt(e.starts_at, { month: "short" })}</span><span className="block text-[20px] font-semibold tabular">{fmt(e.starts_at, { day: "numeric" })}</span></span>
                </span>
                <span className="min-w-0">
                  <Chip>{e.category}</Chip>
                  <h2 className="mt-1 text-[16px] font-semibold text-ink">{e.title}</h2>
                  <p className="text-[13px] text-ink-3">{fmt(e.starts_at, { weekday: "long", hour: "numeric", minute: "2-digit" })} to {fmt(e.ends_at, { hour: "numeric", minute: "2-digit" })}</p>
                </span>
              </div>
              <p className="mt-3 flex-1 text-[14px] text-ink-2">{e.description}</p>
              <p className="mt-3 flex items-center gap-1.5 text-[13px] text-ink-3"><MapPin className="size-3.5" aria-hidden />{e.location}</p>
              <div className="mt-3"><Meter value={e.going} max={e.capacity} label={`${e.going} of ${e.capacity} places taken`} /></div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-[12.5px] text-ink-3 tabular">{e.capacity - e.going} of {e.capacity} places left</span>
                {full ? <Chip tone="neutral">Full</Chip> : (
                  <ActionForm action={rsvpAction}>
                    <input type="hidden" name="event_id" value={e.id} />
                    <Submit size="sm" variant={e.mine ? "secondary" : "primary"}>{e.mine ? "Cancel RSVP" : "RSVP"}</Submit>
                  </ActionForm>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
