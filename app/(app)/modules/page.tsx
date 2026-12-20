import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { DOMAINS, MODULES } from "@/lib/modules";
import { Badge, Card, PageHeader } from "@/components/ui";

export const metadata = { title: "Module catalogue" };
const TONE = { live: "good", foundation: "warn", planned: "neutral" } as const;
const LABEL = { live: "Stage 1 live", foundation: "Foundation", planned: "Planned" } as const;

export default async function ModulesPage() {
  await requireUser();
  const totals = { live: MODULES.filter((m) => m.status === "live").length, foundation: MODULES.filter((m) => m.status === "foundation").length, planned: MODULES.filter((m) => m.status === "planned").length };
  return (
    <>
      <PageHeader eyebrow="Platform" title="Module catalogue" description="All 30 MIHE ONE modules across nine domains, with honest implementation status. Nothing is shown as built unless it works end to end."
        actions={<><Badge tone="good">{totals.live} live</Badge><Badge tone="warn">{totals.foundation} foundation</Badge><Badge>{totals.planned} planned</Badge></>} />
      <div className="grid gap-6 lg:grid-cols-2 2xl:grid-cols-3">
        {DOMAINS.map((d) => {
          const mods = MODULES.filter((m) => m.domain === d.key);
          if (!mods.length) return null;
          return (
            <Card key={d.key} className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-teal">{d.name}</p>
              <p className="text-sm text-ink-3">{d.tagline}</p>
              <ul className="mt-4 space-y-3">
                {mods.map((m) => (
                  <li key={m.no} className="rounded-lg border border-line p-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-ink"><span className="mr-1.5 text-ink-3 tabular">{String(m.no).padStart(2, "0")}</span>{m.href ? <Link href={m.href} className="hover:text-teal">{m.name}</Link> : m.name}</p>
                      <Badge tone={TONE[m.status]}>{LABEL[m.status]}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-ink-3">{m.scope}</p>
                    <p className="mt-1 text-[11px] text-ink-3">Release {m.release}</p>
                  </li>
                ))}
              </ul>
            </Card>
          );
        })}
      </div>
    </>
  );
}
