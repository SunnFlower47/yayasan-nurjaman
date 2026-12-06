"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Search, Users } from "lucide-react";
import { Button, DataTable, Input, PageHeader, Select } from "@/components/shared";
import type { PaginatedUsersResult, RoleMatrixItem } from "../types";
import type { ReauthenticateHandler } from "./ReauthDialog";
import { USER_TABLE_COLUMNS } from "./user-table-columns";

interface UserTableViewProps {
  result: PaginatedUsersResult;
  roles: RoleMatrixItem[];
  filters: { search: string; status: string; roleCode: string };
  canCreate: boolean;
  canManageSuperAdmin?: boolean | undefined;
  onReauthenticate?: ReauthenticateHandler | undefined;
}

function buildUsersUrl(
  base: { search: string; status: string; roleCode: string },
  next: Partial<{ search: string; status: string; roleCode: string; page: number }>
): string {
  const params = new URLSearchParams();
  const s = (next.search ?? base.search).trim();
  const st = next.status ?? base.status;
  const rc = next.roleCode ?? base.roleCode;
  const entries: Array<[string, string, string]> = [
    ["search", s, ""],
    ["status", st, "ALL"],
    ["roleCode", rc, "ALL"],
    ["page", String(next.page ?? 1), "1"],
  ];
  for (const [key, val, emptyVal] of entries) {
    if (val && val !== emptyVal) params.set(key, val);
  }
  const qs = params.toString();
  return qs ? `/admin/pengguna?${qs}` : "/admin/pengguna";
}

export function UserTableView({ result, roles, filters, canCreate }: UserTableViewProps) {
  const router = useRouter();
  const [search, setSearch] = useState(filters.search);
  const [status, setStatus] = useState(filters.status);
  const [roleCode, setRoleCode] = useState(filters.roleCode);

  function pushQuery(
    next: Partial<{ search: string; status: string; roleCode: string; page: number }>
  ) {
    router.push(buildUsersUrl({ search, status, roleCode }, next));
  }

  const statusOptions = [
    { value: "ALL", label: "Semua Status" },
    { value: "ACTIVE", label: "Aktif" },
    { value: "DISABLED", label: "Nonaktif" },
  ];
  const roleOptions = [
    { value: "ALL", label: "Semua Peran" },
    ...roles.map((r) => ({ value: r.code, label: r.name })),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: "Ringkasan", href: "/admin" }, { label: "Pengguna" }]}
        title="Manajemen Pengguna"
        description="Kelola akun pengurus, penugasan peran, sandi sementara, 2FA, dan sesi aktif."
        icon={<Users className="h-5 w-5" />}
        actions={
          canCreate ? (
            <Link
              href="/admin/pengguna/tambah"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-800"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Pengguna
            </Link>
          ) : undefined
        }
      />

      <DataTable
        columns={USER_TABLE_COLUMNS}
        data={result.items}
        keyExtractor={(u) => u.id}
        emptyTitle="Belum ada akun pengguna"
        emptyMessage="Belum ada akun pengguna yang cocok dengan filter pencarian Anda."
        emptyActionLabel={canCreate ? "Tambah Pengguna Baru" : undefined}
        onEmptyAction={
          canCreate ? () => router.push("/admin/pengguna/tambah") : undefined
        }
        toolbar={
          <form
            onSubmit={(e) => {
              e.preventDefault();
              pushQuery({ page: 1 });
            }}
            className="flex w-full flex-wrap items-center gap-2.5"
          >
            <div className="relative min-w-[200px] flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                aria-label="Cari username, nama, atau email"
                placeholder="Cari username, nama, atau email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="w-40">
              <Select
                ariaLabel="Filter status akun"
                value={status}
                options={statusOptions}
                onValueChange={(val) => {
                  setStatus(val);
                  pushQuery({ status: val, page: 1 });
                }}
              />
            </div>
            <div className="w-44">
              <Select
                ariaLabel="Filter peran"
                value={roleCode}
                options={roleOptions}
                onValueChange={(val) => {
                  setRoleCode(val);
                  pushQuery({ roleCode: val, page: 1 });
                }}
              />
            </div>
            <Button type="submit" variant="secondary">
              Terapkan
            </Button>
          </form>
        }
        pagination={{
          currentPage: result.page,
          totalPages: result.totalPages,
          totalItems: result.totalItems,
          pageSize: result.pageSize,
          onPageChange: (page) => pushQuery({ page }),
        }}
      />
    </div>
  );
}
