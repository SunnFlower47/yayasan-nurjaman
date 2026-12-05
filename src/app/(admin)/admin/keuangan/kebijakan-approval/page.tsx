import type { Metadata } from "next";
import { hasPermission, reauthenticateAction, requirePermission } from "@/modules/auth";
import { ApprovalPoliciesView, approvalService } from "@/modules/finance";

export const metadata: Metadata = {
  title: "Kebijakan Approval Keuangan | Panel Pengurus",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function ApprovalPoliciesPage() {
  const ctx = await requirePermission("finance.view", { httpForbidden: true });
  const userId = ctx.sessionWithUser.userId;
  const [policies, requests, roles, canManagePolicies, canApprove] = await Promise.all([
    approvalService.listPolicies(),
    approvalService.listRequests(),
    approvalService.listRoles(),
    hasPermission(userId, "finance.manage_policies"),
    hasPermission(userId, "finance.approve"),
  ]);

  return (
    <ApprovalPoliciesView
      policies={policies}
      requests={requests}
      roles={roles}
      canManagePolicies={canManagePolicies}
      canApprove={canApprove}
      onReauthenticate={reauthenticateAction}
    />
  );
}
