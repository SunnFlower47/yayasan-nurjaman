import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { hasPermission, reauthenticateAction, requirePermission } from "@/modules/auth";
import { roleAdminService, userAdminService, UserDetailView } from "@/modules/users";

export const metadata: Metadata = {
  title: "Detail Pengguna | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function UserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requirePermission("users.view", { httpForbidden: true });
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    notFound();
  }

  let user;
  try {
    user = await userAdminService.getUserDetail(id);
  } catch {
    notFound();
  }

  const [
    matrix,
    availableMembers,
    canUpdate,
    canManageSuperAdmin,
    canDisable,
    canResetPassword,
    canReset2fa,
    canRevokeSessions,
  ] = await Promise.all([
    roleAdminService.getRoleMatrix(),
    userAdminService.listAvailableMembers(user.memberId),
    hasPermission(ctx.sessionWithUser.userId, "users.update"),
    hasPermission(ctx.sessionWithUser.userId, "users.manage_super_admin"),
    hasPermission(ctx.sessionWithUser.userId, "users.disable"),
    hasPermission(ctx.sessionWithUser.userId, "users.reset_password"),
    hasPermission(ctx.sessionWithUser.userId, "users.reset_2fa"),
    hasPermission(ctx.sessionWithUser.userId, "users.revoke_sessions"),
  ]);

  return (
    <UserDetailView
      user={user}
      roles={matrix.roles}
      availableMembers={availableMembers}
      isSelf={ctx.sessionWithUser.userId === user.id}
      permissions={{
        canUpdate,
        canManageSuperAdmin,
        canDisable,
        canResetPassword,
        canReset2fa,
        canRevokeSessions,
      }}
      onReauthenticate={reauthenticateAction}
    />
  );
}
