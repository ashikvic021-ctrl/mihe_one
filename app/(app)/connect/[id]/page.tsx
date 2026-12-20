import { notFound } from "next/navigation";
import { requireUser, has } from "@/lib/auth/session";
import { getCase } from "@/lib/services/connect";
import { PageHeader } from "@/components/ui";
import { CaseDetail } from "@/components/case-detail";

export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const data = await getCase(user, id);
  if (!data) notFound();
  return (
    <>
      <PageHeader eyebrow={user.role === "student" ? "My MIHE · requests" : "MIHE Connect"} title={data.case.number} />
      <CaseDetail data={data} canManage={has(user, "connect.manage")} student={user.role === "student"} />
    </>
  );
}
