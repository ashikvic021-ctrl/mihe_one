import Link from "next/link";
import { PERMISSIONS, type Permission } from "@/lib/auth/permissions";

export default async function Denied({ searchParams }: { searchParams: Promise<{ need?: string }> }) {
  const { need } = await searchParams;
  const label = need && need in PERMISSIONS ? PERMISSIONS[need as Permission] : null;
  return (
    <div className="mx-auto max-w-md p-12 text-center">
      <h1 className="text-xl font-semibold text-ink">You don&apos;t have access to this area</h1>
      <p className="mt-2 text-sm text-ink-3">{label ? `It needs the permission “${label}”, which your role does not include.` : "Your role does not include this area."} Access is checked on the server for every page and action.</p>
      <Link href="/" className="mt-6 inline-block text-sm font-medium text-teal">Back to your workspace</Link>
    </div>
  );
}
