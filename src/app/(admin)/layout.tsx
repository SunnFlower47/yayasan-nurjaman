import type { ReactNode } from "react";
import {
  requireUser,
  getUserRoles,
  getUserPermissions,
  logoutAction,
} from "@/modules/auth";
import { foundationProfileService } from "@/modules/foundation-profile";
import { AdminShell } from "@/components/layout/AdminShell";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const sessionWithUser = await requireUser({
    allowMustChangePassword: true,
    allowUnverifiedMfa: true,
  });

  if (sessionWithUser.user.mustChangePassword) {
    return <div className="min-h-screen bg-neutral-50">{children}</div>;
  }

  if (!sessionWithUser.mfaVerifiedAt) {
    await requireUser();
  }

  const [roles, permissions, foundationInfo] = await Promise.all([
    getUserRoles(sessionWithUser.user.id),
    getUserPermissions(sessionWithUser.user.id),
    foundationProfileService.getPublicProfileInfo().catch(() => null),
  ]);

  return (
    <AdminShell
      user={sessionWithUser.user}
      roles={roles}
      permissions={permissions}
      foundationName={foundationInfo?.name || "Yayasan Nurjaman"}
      logoUrl={foundationInfo?.logoUrl}
      onLogout={logoutAction}
    >
      {children}
    </AdminShell>
  );
}
