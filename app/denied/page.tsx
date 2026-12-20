import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { PERMISSIONS, type Permission } from "@/lib/auth/permissions";
import { buttonClass } from "@/components/ui";

export default async function Denied({ searchParams }: { searchParams: Promise<{ need?: string }> }) {
  const { need } = await searchParams;
  const label = need && need in PERMISSIONS ? PERMISSIONS[need as Permission] : null;
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-6 text-center">
      <ShieldAlert className="mb-4 size-6 text-ink-3" strokeWidth={1.5} aria-hidden />
      <h1 className="text-[20px] font-semibold tracking-[-0.01em] text-ink">You don&apos;t have access to this area</h1>
      <p className="mt-2 text-[13px] text-ink-3">{label ? `It needs the permission “${label}”, which your role does not include.` : "Your role does not include this area."} Access is checked on the server for every page and action.</p>
      <Link href="/" className={`${buttonClass("secondary")} mt-6`}>Back to your workspace</Link>
    </main>
  );
}
