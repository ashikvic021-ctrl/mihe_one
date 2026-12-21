import { notFound } from "next/navigation";
import { requireUser, has } from "@/lib/auth/session";
import { getCase } from "@/lib/services/connect";
import { CaseDetail } from "@/components/case-detail";

export const metadata = { title: "Service case" };

export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const data = await getCase(user, id);
  if (!data) notFound();
  return <CaseDetail data={data} canManage={has(user, "connect.manage")} student={user.role === "student"} />;
}
