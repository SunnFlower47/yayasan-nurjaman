import React from "react";
import Link from "next/link";
import type { ColumnDef } from "@/components/shared/DataTable";
import type { MemberSummaryItem } from "../types";

const STATUS_BADGE: Record<MemberSummaryItem["status"], { label: string; cls: string }> =
  {
    ACTIVE: { label: "Aktif", cls: "bg-emerald-50 text-emerald-800" },
    INACTIVE: { label: "Nonaktif", cls: "bg-stone-100 text-stone-700" },
    RESIGNED: { label: "Mengundurkan Diri", cls: "bg-red-50 text-red-700" },
  };

export const MEMBER_TABLE_COLUMNS: ColumnDef<MemberSummaryItem>[] = [
  {
    key: "identity",
    header: "Nomor & Nama",
    render: (m) => (
      <div>
        <Link
          href={`/admin/anggota/${m.id}`}
          className="font-semibold text-stone-900 hover:text-emerald-800 hover:underline"
        >
          {m.fullName}
        </Link>
        <p className="font-mono text-xs text-stone-500">{m.memberNo}</p>
      </div>
    ),
  },
  {
    key: "nik",
    header: "NIK (Tersamar)",
    render: (m) => (
      <span className="font-mono text-xs text-stone-600">{m.maskedNik ?? "-"}</span>
    ),
  },
  {
    key: "positions",
    header: "Jabatan Aktif",
    render: (m) =>
      m.activePositions.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {m.activePositions.map((pos) => (
            <span
              key={pos}
              className="rounded bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-800"
            >
              {pos}
            </span>
          ))}
        </div>
      ) : (
        <span className="text-xs text-stone-400">Belum ditetapkan</span>
      ),
  },
  {
    key: "kta",
    header: "KTA",
    render: (m) => (
      <span
        className={`rounded px-2 py-0.5 text-xs font-medium ${
          m.ktaStatus === "ISSUED"
            ? "bg-emerald-50 text-emerald-800"
            : "bg-amber-50 text-amber-800"
        }`}
      >
        {m.ktaStatus === "ISSUED" ? `Terbit (${m.ktaNo || "-"})` : "Belum Dibuat"}
      </span>
    ),
  },
  {
    key: "status",
    header: "Status",
    render: (m) => {
      const badge = STATUS_BADGE[m.status];
      return (
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.cls}`}
        >
          {badge.label}
        </span>
      );
    },
  },
  {
    key: "action",
    header: "Aksi",
    align: "right",
    render: (m) => (
      <Link
        href={`/admin/anggota/${m.id}`}
        className="text-xs font-semibold text-emerald-800 hover:underline"
      >
        Detail →
      </Link>
    ),
  },
];
