import type { Metadata } from "next";
import { LayoutDashboard } from "lucide-react";
import { can, getUserPermissions, getUserRoles, requireUser } from "@/modules/auth";
import { auditService } from "@/modules/audit";
import { memberService } from "@/modules/members";
import { userAdminService } from "@/modules/users";
import { PageHeader, StatusBadge } from "@/components/shared";
import {
  buildQuickLinks,
  DashboardSummaryGrid,
  QuickLinksSection,
  RecentAuditSection,
} from "./dashboard-sections";

export const metadata: Metadata = {
  title: "Panel Administrasi | Yayasan Nurjaman Bongas Purwakarta",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

async function loadMemberMetric(canMembers: boolean) {
  if (!canMembers) return { activeMembers: null, notIssuedKta: null };
  const [membersRes, notIssuedKta] = await Promise.all([
    memberService.listMembers({ page: 1, pageSize: 1, status: "ACTIVE" }),
    memberService.countMembersWithoutKta(),
  ]);
  return { activeMembers: membersRes.totalItems, notIssuedKta };
}

async function loadUserMetric(canUsers: boolean): Promise<number | null> {
  if (!canUsers) return null;
  const res = await userAdminService.listUsers({
    page: 1,
    pageSize: 1,
    status: "ACTIVE",
  });
  return res.totalItems;
}

async function loadAuditMetric(canAudit: boolean) {
  if (!canAudit) return null;
  const res = await auditService.getAuditLogs({ page: 1, pageSize: 5 });
  return res.data;
}

export default async function AdminDashboardPage() {
  const session = await requireUser();
  const [roles, permissions] = await Promise.all([
    getUserRoles(session.user.id),
    getUserPermissions(session.user.id),
  ]);

  const canMembers = can(permissions, "members.view");
  const canUsers = can(permissions, "users.view");
  const canAudit = can(permissions, "audit.view");

  const [memberStats, activeUsers, recentAudits] = await Promise.all([
    loadMemberMetric(canMembers),
    loadUserMetric(canUsers),
    loadAuditMetric(canAudit),
  ]);

  const quickLinks = buildQuickLinks(permissions);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Halo, ${session.user.name}`}
        description="Ringkasan operasional Panel Manajemen Yayasan Nurjaman Bongas Purwakarta."
        icon={<LayoutDashboard className="h-5 w-5" aria-hidden="true" />}
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            {roles.map((r) => (
              <StatusBadge key={r.code} variant="primary">
                {r.name}
              </StatusBadge>
            ))}
          </div>
        }
      />

      <DashboardSummaryGrid
        canMembers={canMembers}
        canUsers={canUsers}
        activeMembers={memberStats.activeMembers}
        notIssuedKta={memberStats.notIssuedKta}
        activeUsers={activeUsers}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <QuickLinksSection links={quickLinks} />
        {canAudit && recentAudits && <RecentAuditSection logs={recentAudits} />}
      </div>
    </div>
  );
}
