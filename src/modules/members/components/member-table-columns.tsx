import React from "react";
import Link from "next/link";
import type { ColumnDef } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { formatKtaTableText, KTA_STATUS_META } from "../lib/kta-status";
import type { MemberSummaryItem } from "../types";

const STATUS_BADGE: Record<
  MemberSummaryItem["status"],
  { label: string; variant: "success" | "neutral" | "danger" }
> = {
  ACTIVE: { label: "Aktif", variant: "success" },
  INACTIVE: { label: "Nonaktif", variant: "neutral" },
  RESIGNED: { label: "Mengundurkan Diri", variant: "danger" },
};

export const MEMBER_TABLE_COLUMNS: ColumnDef<MemberSummaryItem>[] = [
  {
    key: "identity",
    header: "Nomor & Nama",
    render: (m) => (
      <div>
        <Link
          href={`/admin/anggota/${m.id}`}
          className="font-semibold text-foreground hover:text-primary-800 hover:underline"
        >
          {m.fullName}
        </Link>
        <p className="font-mono text-xs tabular-nums text-muted-foreground">
          {m.memberNo}
        </p>
      </div>
    ),
  },
  {
    key: "nik",
    header: "NIK (Tersamar)",
    render: (m) => (
      <span className="font-mono text-xs tabular-nums text-muted-foreground">
        {m.maskedNik ?? "-"}
      </span>
    ),
  },
  {
    key: "positions",
    header: "Jabatan Aktif",
    render: (m) =>
      m.activePositions.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {m.activePositions.map((pos) => (
            <StatusBadge key={pos} variant="neutral">
              {pos}
            </StatusBadge>
          ))}
        </div>
      ) : (
        <span className="text-xs text-muted-foreground">Belum ditetapkan</span>
      ),
  },
  {
    key: "kta",
    header: "KTA",
    render: (m) => {
      const meta = KTA_STATUS_META[m.ktaStatus];
      return (
        <StatusBadge variant={meta.variant}>
          {formatKtaTableText(m.ktaStatus, m.ktaNo)}
        </StatusBadge>
      );
    },
  },
  {
    key: "status",
    header: "Status",
    render: (m) => {
      const badge = STATUS_BADGE[m.status];
      return <StatusBadge variant={badge.variant}>{badge.label}</StatusBadge>;
    },
  },
  {
    key: "action",
    header: "Aksi",
    align: "right",
    render: (m) => (
      <Link
        href={`/admin/anggota/${m.id}`}
        className="text-xs font-semibold text-primary-800 hover:underline"
      >
        Detail →
      </Link>
    ),
  },
];
