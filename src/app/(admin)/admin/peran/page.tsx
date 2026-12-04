import type { Metadata } from "next";
import { hasPermission, reauthenticateAction, requirePermission } from "@/modules/auth";
import { roleAdminService, RoleMatrixView } from "@/modules/users";

export const metadata: Metadata = {
  title: "Peran & Matriks Izin | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function RolesMatrixPage() {
  const ctx = await requirePermission("roles.view", { httpForbidden: true });
  const [{ roles, permissions }, canUpdate] = await Promise.all([
    roleAdminService.getRoleMatrix(),
    hasPermission(ctx.sessionWithUser.userId, "roles.update"),
  ]);

  return (
    <RoleMatrixView
      roles={roles}
      permissions={permissions}
      canUpdate={canUpdate}
      onReauthenticate={reauthenticateAction}
    />
  );
}
