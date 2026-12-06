"use client";

import type { AuditLogRecord } from "@/modules/audit";
import type { ColumnDef } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Tooltip } from "@/components/shared/Tooltip";

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(date));
}

function getActionVariant(action: string): "danger" | "warning" | "info" | "primary" {
  const lower = action.toLowerCase();
  if (lower.includes("delete") || lower.includes("denied") || lower.includes("revoke")) {
    return "danger";
  }
  if (lower.includes("reset") || lower.includes("void")) return "warning";
  if (lower.includes("create") || lower.includes("login")) return "primary";
  return "info";
}

function renderDetails(item: AuditLogRecord) {
  const raw = item.after ?? item.before;
  if (!raw) return <span className="text-xs text-muted-foreground">-</span>;
  const jsonText = JSON.stringify(raw);
  return (
    <Tooltip
      content={<span className="break-all font-mono text-[11px]">{jsonText}</span>}
    >
      <span className="inline-block max-w-[220px] cursor-help truncate rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[11px] text-neutral-700">
        {jsonText}
      </span>
    </Tooltip>
  );
}

export const auditColumns: ColumnDef<AuditLogRecord>[] = [
  {
    key: "createdAt",
    header: "Waktu (WIB)",
    render: (item) => (
      <span className="whitespace-nowrap font-mono text-xs tabular-nums text-foreground">
        {formatDate(item.createdAt)}
      </span>
    ),
  },
  {
    key: "actor",
    header: "Aktor",
    render: (item) => (
      <div>
        <p className="text-xs font-medium text-foreground">
          {item.actor?.name ?? "Sistem"}
        </p>
        <p className="font-mono text-[11px] text-muted-foreground">
          @{item.actor?.username ?? item.actorUserId?.slice(0, 8) ?? "system"}
        </p>
      </div>
    ),
  },
  {
    key: "action",
    header: "Aksi",
    render: (item) => (
      <StatusBadge variant={getActionVariant(item.action)} className="font-mono">
        {item.action}
      </StatusBadge>
    ),
  },
  {
    key: "entityType",
    header: "Entitas",
    render: (item) => (
      <span className="text-xs text-foreground">
        <span className="font-medium">{item.entityType}</span>
        {item.entityId && (
          <span className="block max-w-[120px] truncate font-mono text-[11px] text-muted-foreground">
            {item.entityId}
          </span>
        )}
      </span>
    ),
  },
  {
    key: "details",
    header: "Perubahan",
    render: renderDetails,
  },
  {
    key: "requestId",
    header: "Request ID / IP",
    render: (item) => (
      <div className="font-mono text-[11px] tabular-nums text-muted-foreground">
        <p>{item.ip ?? "127.0.0.1"}</p>
        {item.requestId && (
          <p className="max-w-[100px] truncate text-[10px] text-neutral-500">
            {item.requestId}
          </p>
        )}
      </div>
    ),
  },
];
