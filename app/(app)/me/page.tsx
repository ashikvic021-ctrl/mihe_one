import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getStudent360 } from "@/lib/services/records";
import { categories } from "@/lib/services/connect";
import { campusAssets } from "@/lib/services/records";
import { Card, CardHeader, PageHeader, inputClass, labelClass } from "@/components/ui";
import { Student360 } from "@/components/student-360";
import { NewCaseForm } from "@/components/new-case-form";
import { ActionForm, Submit } from "@/components/action-form";
import { reportFaultAction } from "@/app/actions";

export const metadata = { title: "My MIHE" };

export default async function MyMihe() {
  const user = await requireUser();
  if (user.role !== "student" || !user.student_id) redirect("/");
  const [data, cats, assets] = await Promise.all([getStudent360(user, user.student_id), categories(), campusAssets()]);
  if (!data) redirect("/login");
  return (
    <>
      <PageHeader eyebrow="My MIHE" title={`Hi ${user.full_name.split(" ")[0]}`} description="Your course, fees and requests in one place. Ask for anything below and we'll route it to the right team." />
      <Student360 data={data} self side={
        <>
          <Card><CardHeader title="Ask MIHE" description="One place for every request" /><NewCaseForm categories={cats} staff={false} /></Card>
          <Card>
            <CardHeader title="Report a campus problem" description="Same as scanning the QR code in the room" />
            <ActionForm action={reportFaultAction} resetOnSuccess className="space-y-2 p-5">
              <label className={labelClass} htmlFor="asset_id">Equipment</label>
              <select id="asset_id" name="asset_id" className={inputClass}>{assets.map((a) => <option key={a.id} value={a.id}>{a.name} — {a.room}, {a.campus}</option>)}</select>
              <textarea name="description" required rows={2} className={`${inputClass} h-auto py-2`} placeholder="What's wrong?" aria-label="Description" />
              <Submit size="sm">Report</Submit>
            </ActionForm>
          </Card>
        </>
      } />
    </>
  );
}
