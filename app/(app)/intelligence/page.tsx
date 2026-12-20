import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { examples } from "@/lib/services/intelligence";
import { Eyebrow, PageHeader } from "@/components/ui";
import { Assistant } from "@/components/assistant";

export const metadata = { title: "MIHE Intelligence" };

export default async function IntelligencePage() {
  const user = await requireUser();
  if (user.role === "student") redirect("/me");
  return (
    <>
      <PageHeader title="MIHE Intelligence" meta={<span>Also available on every page from the header, or with Ctrl + .</span>} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <Assistant examples={examples(user)} />
        <aside className="space-y-5 text-[13px] text-ink-2 self-start rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)] p-5">
          <div>
            <Eyebrow className="mb-2">Authority</Eyebrow>
            <p><span className="font-medium text-ink">Level L1: read and explain.</span> Answers come from permission-checked queries over governed records. It cannot change anything.</p>
          </div>
          <div className="border-t border-line pt-5">
            <Eyebrow className="mb-2">How it works today</Eyebrow>
            <p>No language model is connected and nothing leaves MIHE ONE. Release 5 adds a provider-independent AI gateway that uses these same queries as its only tools, so it can never see more than you can.</p>
          </div>
          <p className="border-t border-line pt-5 text-xs text-ink-3">AI never makes final academic decisions, cancels enrolments or CoEs, approves payments, decides complaints or makes clinical decisions.</p>
        </aside>
      </div>
    </>
  );
}
