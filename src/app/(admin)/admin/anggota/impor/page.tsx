import type { Metadata } from "next";
import { reauthenticateAction, requirePermission } from "@/modules/auth";
import { MemberImportView } from "@/modules/members";

export const metadata: Metadata = {
  title: "Impor Anggota CSV | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function MemberImportPage() {
  await requirePermission("members.import", { httpForbidden: true });
  return <MemberImportView onReauthenticate={reauthenticateAction} />;
}
