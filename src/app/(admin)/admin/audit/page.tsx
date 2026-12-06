import type { Metadata } from "next";
import { History } from "lucide-react";
import { requirePermission } from "@/modules/auth";
import { auditService } from "@/modules/audit";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable } from "@/components/shared/DataTable";
import { auditColumns } from "./audit-columns";
import { AuditFilterToolbar } from "./AuditFilterToolbar";

export const metadata: Metadata = {
  title: "Jejak Audit | Yayasan Nurjaman Bongas Purwakarta",
  robots: { index: false, follow: false },
};

interface SearchParams {
  page?: string | undefined;
  action?: string | undefined;
  startDate?: string | undefined;
  endDate?: string | undefined;
}

function parseAuditFilter(params: SearchParams) {
  const page = Math.max(1, parseInt(params.page || "1", 10) || 1);
  const action = params.action?.trim() || undefined;
  const startDate = params.startDate ? new Date(params.startDate) : undefined;
  const endDate = params.endDate ? new Date(params.endDate) : undefined;
  const hasFilter = Boolean(action || params.startDate || params.endDate);
  return { page, action, startDate, endDate, hasFilter };
}

export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requirePermission("audit.view", { httpForbidden: true });

  const resolved = await searchParams;
  const filter = parseAuditFilter(resolved);

  const paginated = await auditService.getAuditLogs({
    page: filter.page,
    pageSize: 15,
    action: filter.action,
    startDate: filter.startDate,
    endDate: filter.endDate,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: "Ringkasan", href: "/admin" }, { label: "Jejak Audit" }]}
        title="Jejak Audit Sistem"
        description="Riwayat aktivitas terpusat, append-only, dan nirubah sesuai standar kepatuhan regulasi."
        icon={<History className="h-5 w-5" aria-hidden="true" />}
      />

      <AuditFilterToolbar
        action={filter.action}
        startDate={resolved.startDate}
        endDate={resolved.endDate}
        hasFilter={filter.hasFilter}
      />

      <DataTable
        columns={auditColumns}
        data={paginated.data}
        keyExtractor={(item) => item.id}
        density="dense"
        densityToggleable
        emptyTitle="Belum Ada Riwayat Audit"
        emptyMessage="Belum ada riwayat aktivitas yang tercatat untuk filter ini."
        pagination={{
          currentPage: paginated.page,
          totalPages: paginated.totalPages,
          totalItems: paginated.total,
          pageSize: paginated.pageSize,
          basePath: "/admin/audit",
        }}
      />
    </div>
  );
}
