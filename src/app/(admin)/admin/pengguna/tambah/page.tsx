import type { Metadata } from "next";
import { reauthenticateAction, requirePermission } from "@/modules/auth";
import { CreateUserPageView, roleAdminService } from "@/modules/users";

export const metadata: Metadata = {
  title: "Tambah Pengguna | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function CreateUserPage() {
  const ctx = await requirePermission("users.create", { httpForbidden: true });
  const matrix = await roleAdminService.getRoleMatrix();
  const canManageSuperAdmin = ctx.permissions.includes("users.manage_super_admin");

  return (
    <CreateUserPageView
      roles={matrix.roles}
      canManageSuperAdmin={canManageSuperAdmin}
      onReauthenticate={reauthenticateAction}
    />
  );
}
