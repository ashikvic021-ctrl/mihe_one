import { requirePermission } from "@/lib/auth/session";
import { Suspense } from "react";
import DetailsPage from "@/components/my/pages/details";

export const metadata = { title: "My details · My MIHE" };

export default async function Route() {
  await requirePermission("self.portal");
  return <Suspense><DetailsPage /></Suspense>;
}
