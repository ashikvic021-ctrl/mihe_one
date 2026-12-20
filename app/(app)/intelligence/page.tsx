import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { examples } from "@/lib/services/intelligence";
import { Badge, Card, PageHeader } from "@/components/ui";
import { Assistant } from "@/components/assistant";

export const metadata = { title: "MIHE Intelligence" };

export default async function IntelligencePage() {
  const user = await requireUser();
  if (user.role === "student") redirect("/me");
  return (
    <>
      <PageHeader eyebrow="MIHE Intelligence" title="Ask MIHE ONE" description="Operational questions answered from governed records, limited to what your role may see. Every answer names its source."
        actions={<Badge tone="info">Level L1 · read & explain</Badge>} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Assistant examples={examples(user)} />
        <Card className="h-fit p-5 text-sm text-ink-2">
          <h2 className="font-medium text-ink">How this works today</h2>
          <p className="mt-2">Stage 1 matches your question to permission-checked queries. No language model is connected and nothing leaves MIHE ONE.</p>
          <p className="mt-2">Release 5 adds a provider-independent AI gateway that uses these same queries as its only tools, so it can never see more than you can.</p>
          <p className="mt-2 text-xs text-ink-3">AI will never make final academic decisions, cancel enrolments or CoEs, approve payments, decide complaints or make clinical decisions.</p>
        </Card>
      </div>
    </>
  );
}
