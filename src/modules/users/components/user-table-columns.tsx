import React from "react";
import Link from "next/link";
import { StatusBadge, type ColumnDef } from "@/components/shared";
import type { UserSummaryItem } from "../types";

export const USER_TABLE_COLUMNS: ColumnDef<UserSummaryItem>[] = [
  {
    key: "identity",
    header: "Pengguna",
    render: (u) => (
      <div>
        <Link
          href={`/admin/pengguna/${u.id}`}
          className="font-semibold text-foreground hover:text-primary hover:underline"
        >
          {u.name}
        </Link>
        <p className="font-mono text-xs text-muted-foreground">@{u.username}</p>
      </div>
    ),
  },
  {
    key: "email",
    header: "Email",
    render: (u) => <span className="text-neutral-700">{u.email}</span>,
  },
  {
    key: "roles",
    header: "Peran",
    render: (u) => (
      <div className="flex flex-wrap gap-1">
        {u.roles.map((r) => (
          <StatusBadge key={r.code} variant="neutral">
            {r.name}
          </StatusBadge>
        ))}
      </div>
    ),
  },
  {
    key: "security",
    header: "Keamanan",
    render: (u) => (
      <div className="flex flex-wrap gap-1">
        <StatusBadge variant={u.hasTwoFactor ? "success" : "warning"}>
          {u.hasTwoFactor ? "2FA Aktif" : "Belum 2FA"}
        </StatusBadge>
        {u.mustChangePassword && (
          <StatusBadge variant="accent">Wajib Ganti Sandi</StatusBadge>
        )}
      </div>
    ),
  },
  {
    key: "status",
    header: "Status",
    render: (u) => (
      <StatusBadge variant={u.status === "ACTIVE" ? "success" : "danger"}>
        {u.status === "ACTIVE" ? "Aktif" : "Nonaktif"}
      </StatusBadge>
    ),
  },
  {
    key: "action",
    header: "Aksi",
    align: "right",
    render: (u) => (
      <Link
        href={`/admin/pengguna/${u.id}`}
        className="text-xs font-semibold text-primary hover:underline"
      >
        Kelola →
      </Link>
    ),
  },
];
