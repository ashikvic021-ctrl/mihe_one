import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth/session";
import { getPortal } from "@/lib/services/portal";
import { overlaps } from "@/lib/portal-rules";
import { ActionForm, Submit } from "@/components/action-form";
import { switchClassAction } from "@/app/actions";
import { PageHeader, cx, panelClass } from "@/components/ui";
import { Chip, KIND_LABEL, WEEKDAYS } from "@/components/portal";
import { todayWeekday } from "@/lib/portal-time";

export const metadata = { title: "Timetable · My MIHE" };

const START = 8, END = 18; // 8 am to 6 pm
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

export default async function Timetable() {
  const user = await requirePermission("self.portal");
  if (!user.student_id) redirect("/");
  const p = await getPortal(user);
  const mine = p.activities.filter((a) => a.mine);
  const today = todayWeekday();
  const units = [...new Set(p.activities.map((a) => a.unit_code))];
  const hours = Array.from({ length: END - START }, (_, i) => START + i);
  const rowH = 52;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader eyebrow="My study" title="Timetable" description={`${p.period?.label ?? ""} · ${p.student.campus}. Change a tutorial or lab below: we check clashes and seats before saving.`} />

      <section aria-label="Weekly timetable" className={cx(panelClass, "mb-8 overflow-x-auto p-4")}>
        <div className="grid min-w-[720px]" style={{ gridTemplateColumns: "56px repeat(5, minmax(0, 1fr))" }}>
          <div />
          {[1, 2, 3, 4, 5].map((d) => <div key={d} className={cx("pb-2 text-center text-[13px] font-semibold", d === today ? "text-teal" : "text-ink-3")}>{WEEKDAYS[d]}</div>)}
          <div className="relative" style={{ height: rowH * hours.length }}>
            {hours.map((h, i) => <span key={h} className="absolute right-2 -translate-y-1/2 text-[12px] text-ink-4 tabular" style={{ top: i * rowH }}>{String(h).padStart(2, "0")}:00</span>)}
          </div>
          {[1, 2, 3, 4, 5].map((d) => (
            <div key={d} className={cx("relative border-l border-line", d === today && "bg-teal-soft/40")} style={{ height: rowH * hours.length }}>
              {hours.map((h, i) => <span key={h} className="absolute inset-x-0 border-t border-line/70" style={{ top: i * rowH }} aria-hidden />)}
              {mine.filter((a) => a.weekday === d).map((a, i) => {
                const top = ((toMin(a.starts) - START * 60) / 60) * rowH;
                const height = ((toMin(a.ends) - toMin(a.starts)) / 60) * rowH;
                return (
                  <div key={a.id} className="animate-rise absolute inset-x-1 overflow-hidden rounded-lg border-l-4 border-teal bg-surface px-2 py-1.5 text-[12.5px] leading-snug shadow-quiet" style={{ top, height: height - 3, ["--i" as string]: i }}>
                    <p className="font-semibold text-ink">{a.unit_code} {KIND_LABEL[a.kind]}</p>
                    <p className="text-ink-3">{a.starts}–{a.ends}</p>
                    <p className="truncate text-ink-4">{a.room}</p>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="h-reg">
        <h2 id="h-reg" className="mb-3 text-[18px] font-semibold text-ink">Class registration</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {units.map((code) => {
            const acts = p.activities.filter((a) => a.unit_code === code);
            return (
              <div key={code} className={cx(panelClass, "p-5")}>
                <h3 className="text-[15.5px] font-semibold text-ink">{code} {acts[0]?.unit_name}</h3>
                <ul className="mt-2 divide-y divide-line">
                  {acts.map((a) => {
                    const options = acts.filter((x) => x.kind === a.kind).length;
                    const clash = !a.mine && mine.find((m) => !(m.unit_code === a.unit_code && m.kind === a.kind) && overlaps(m, a));
                    const left = a.capacity - a.taken;
                    return (
                      <li key={a.id} className="flex flex-wrap items-center gap-3 py-2.5">
                        <span className="min-w-0 flex-1 text-[14px]">
                          <span className="block text-ink">{KIND_LABEL[a.kind]} · {WEEKDAYS[a.weekday]} {a.starts}–{a.ends}</span>
                          <span className="block text-[12.5px] text-ink-3">{a.room} · {left} seat{left === 1 ? "" : "s"} left</span>
                        </span>
                        {a.mine ? <Chip tone="good">Registered</Chip> : options < 2 ? null : clash ? (
                          <Chip tone="mandatory">Clashes with {clash.unit_code} {KIND_LABEL[clash.kind].toLowerCase()}</Chip>
                        ) : (
                          <ActionForm action={switchClassAction}>
                            <input type="hidden" name="activity_id" value={a.id} />
                            <Submit size="sm" variant="secondary">Switch to this time</Submit>
                          </ActionForm>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
