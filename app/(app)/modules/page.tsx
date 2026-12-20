import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { DOMAINS, MODULES } from "@/lib/modules";
import { PageHeader, Status } from "@/components/ui";

export const metadata = { title: "Modules" };
const TONE = { live: "good", foundation: "warn", planned: "neutral" } as const;
const LABEL = { live: "Live", foundation: "Foundation", planned: "Planned" } as const;

export default async function ModulesPage() {
  await requireUser();
  const count = (s: keyof typeof LABEL) => MODULES.filter((m) => m.status === s).length;
  return (
    <>
      <PageHeader title="Modules" meta={<span className="tabular">{MODULES.length} modules across {DOMAINS.length} domains · {count("live")} live · {count("foundation")} foundation · {count("planned")} planned</span>} />
      <p className="mb-8 max-w-3xl text-[13px] text-ink-3">Nothing is shown as built unless it works end to end. Foundation modules have a first working slice on the shared engine.</p>
      <div className="space-y-4">
        {DOMAINS.map((d) => {
          const mods = MODULES.filter((m) => m.domain === d.key);
          if (!mods.length) return null;
          return (
            <section key={d.key} aria-labelledby={`d-${d.key}`} className="grid gap-x-10 gap-y-3 rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)] p-5 lg:grid-cols-[220px_minmax(0,1fr)]">
              <div><h2 id={`d-${d.key}`} className="text-[15px] font-semibold text-ink">{d.name}</h2><p className="text-[13px] text-ink-3">{d.tagline}</p></div>
              <ul className="divide-y divide-line">
                {mods.map((m) => (
                  <li key={m.no} className="grid grid-cols-[32px_minmax(0,1fr)_auto] gap-x-3 py-2.5 first:pt-0">
                    <span className="text-xs leading-5 text-ink-4 tabular">{String(m.no).padStart(2, "0")}</span>
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-medium text-ink">{m.href ? <Link href={m.href} className="hover:text-teal-strong">{m.name}</Link> : m.name}</p>
                      <p className="mt-0.5 text-xs text-ink-3">{m.scope}</p>
                    </div>
                    <span className="text-right"><Status status={m.status} tone={TONE[m.status]} label={LABEL[m.status]} className="text-xs" /><span className="block text-[11px] text-ink-4">Release {m.release}</span></span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
