"use client";

import type { AuditLogRecord } from "@/modules/audit";
import { DataTable, type PaginationProps } from "@/components/shared/DataTable";
import { auditColumns } from "./audit-columns";

export function AuditTableClient({
  data,
  pagination,
}: {
  data: AuditLogRecord[];
  pagination: PaginationProps;
}) {
  return (
    <DataTable
      columns={auditColumns}
      data={data}
      keyExtractor={(item) => item.id}
      density="dense"
      densityToggleable
      emptyTitle="Belum Ada Riwayat Audit"
      emptyMessage="Belum ada riwayat aktivitas yang tercatat untuk filter ini."
      pagination={pagination}
    />
  );
}
