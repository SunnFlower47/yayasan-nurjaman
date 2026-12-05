import type { ReactNode } from "react";
import {
  getUserPermissions,
  getUserRoles,
  reauthenticateAction,
  requirePermission,
  requireUser,
} from "@/modules/auth";
import { CoaDraftBanner, coaService, FinanceShellNav } from "@/modules/finance";

export const dynamic = "force-dynamic";

export default async function FinanceLayout({ children }: { children: ReactNode }) {
  const sessionWithUser = await requireUser();
  const [roles, permissions] = await Promise.all([
    getUserRoles(sessionWithUser.user.id),
    getUserPermissions(sessionWithUser.user.id),
  ]);

  const canViewFinance = permissions.includes("finance.view");
  const canViewCoa = permissions.includes("coa.view");
  if (!canViewFinance && !canViewCoa) {
    await requirePermission("finance.view", { httpForbidden: true });
  }

  const coaStatus = await coaService.getCoaValidationStatus();
  const isSuperAdmin = roles.some((r) => r.code === "SUPER_ADMIN");

  return (
    <div className="space-y-5">
      <CoaDraftBanner
        status={coaStatus}
        isSuperAdmin={isSuperAdmin}
        onReauthenticate={reauthenticateAction}
      />
      <FinanceShellNav canViewCoa={canViewCoa} canViewFinance={canViewFinance} />
      {children}
    </div>
  );
}
