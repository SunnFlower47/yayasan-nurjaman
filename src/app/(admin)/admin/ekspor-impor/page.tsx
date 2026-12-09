import type { Metadata } from "next";
import {
  getUserPermissions,
  reauthenticateAction,
  requirePermission,
  requireUser,
} from "@/modules/auth";
import { ExportImportHubView } from "@/modules/export-center";
import { checkExportNikReauthAction, MemberImportView } from "@/modules/members";

export const metadata: Metadata = {
  title: "Ekspor & Impor Terpusat | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function ExportImportCenterPage() {
  const sessionWithUser = await requireUser();
  const permissions = await getUserPermissions(sessionWithUser.user.id);

  const canExportMembers = permissions.includes("members.export");
  const canImportMembers = permissions.includes("members.import");
  const canExportFinance = permissions.includes("finance.view");
  const canViewNik = permissions.includes("members.view_nik");

  if (!canExportMembers && !canImportMembers && !canExportFinance) {
    await requirePermission("members.export", { httpForbidden: true });
  }

  return (
    <ExportImportHubView
      permissions={{
        canExportMembers,
        canViewNik,
        canImportMembers,
        canExportFinance,
      }}
      onReauthenticate={reauthenticateAction}
      onCheckExportNikReauth={checkExportNikReauthAction}
      importSlot={
        canImportMembers ? (
          <MemberImportView onReauthenticate={reauthenticateAction} hideHeader />
        ) : null
      }
    />
  );
}
