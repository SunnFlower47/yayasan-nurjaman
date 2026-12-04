import React from "react";
import Link from "next/link";
import type { ColumnDef } from "@/components/shared/DataTable";
import type { UserSummaryItem } from "../types";

export const USER_TABLE_COLUMNS: ColumnDef<UserSummaryItem>[] = [
  {
    key: "identity",
    header: "Pengguna",
    render: (u) => (
      <div>
        <Link
          href={`/admin/pengguna/${u.id}`}
          className="font-semibold text-stone-900 hover:text-emerald-800 hover:underline"
        >
          {u.name}
        </Link>
        <p className="font-mono text-xs text-stone-500">@{u.username}</p>
      </div>
    ),
  },
  {
    key: "email",
    header: "Email",
    render: (u) => <span className="text-stone-700">{u.email}</span>,
  },
  {
    key: "roles",
    header: "Peran",
    render: (u) => (
      <div className="flex flex-wrap gap-1">
        {u.roles.map((r) => (
          <span
            key={r.code}
            className="rounded bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-800"
          >
            {r.name}
          </span>
        ))}
      </div>
    ),
  },
  {
    key: "security",
    header: "Keamanan",
    render: (u) => (
      <div className="flex flex-wrap gap-1">
        <span
          className={`rounded px-2 py-0.5 text-xs font-medium ${
            u.hasTwoFactor
              ? "bg-emerald-50 text-emerald-800"
              : "bg-amber-50 text-amber-800"
          }`}
        >
          {u.hasTwoFactor ? "2FA Aktif" : "Belum 2FA"}
        </span>
        {u.mustChangePassword && (
          <span className="rounded bg-stone-100 px-2 py-0.5 text-xs text-stone-700">
            Ganti Sandi
          </span>
        )}
      </div>
    ),
  },
  {
    key: "status",
    header: "Status",
    render: (u) => (
      <span
        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
          u.status === "ACTIVE"
            ? "bg-emerald-50 text-emerald-800"
            : "bg-red-50 text-red-700"
        }`}
      >
        {u.status === "ACTIVE" ? "Aktif" : "Nonaktif"}
      </span>
    ),
  },
  {
    key: "action",
    header: "Aksi",
    align: "right",
    render: (u) => (
      <Link
        href={`/admin/pengguna/${u.id}`}
        className="text-xs font-semibold text-emerald-800 hover:underline"
      >
        Kelola →
      </Link>
    ),
  },
];
