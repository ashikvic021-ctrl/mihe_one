import { redirect } from "next/navigation";

/** Older My MIHE address, kept so bookmarks still work. */
export default function Moved() {
  redirect("/me/announcements");
}
