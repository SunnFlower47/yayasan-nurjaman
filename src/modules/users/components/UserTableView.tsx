"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, Users } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable } from "@/components/shared/DataTable";
import { Button } from "@/components/shared/Button";
import type { PaginatedUsersResult, RoleMatrixItem } from "../types";
import { CreateUserDialog } from "./CreateUserDialog";
import { TempPasswordDialog } from "./TempPasswordDialog";
import { ReauthDialog, type ReauthenticateHandler } from "./ReauthDialog";
import { USER_TABLE_COLUMNS } from "./user-table-columns";

interface UserTableViewProps {
  result: PaginatedUsersResult;
  roles: RoleMatrixItem[];
  filters: { search: string; status: string; roleCode: string };
  canCreate: boolean;
  canManageSuperAdmin: boolean;
  onReauthenticate: ReauthenticateHandler;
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

export function UserTableView({
  result,
  roles,
  filters,
  canCreate,
  canManageSuperAdmin,
  onReauthenticate,
}: UserTableViewProps) {
  const router = useRouter();
  const [search, setSearch] = useState(filters.search);
  const [status, setStatus] = useState(filters.status);
  const [roleCode, setRoleCode] = useState(filters.roleCode);
  const [createOpen, setCreateOpen] = useState(false);
  const [tempCreds, setTempCreds] = useState<{
    username: string;
    tempPassword: string;
  } | null>(null);
  const [pendingRetry, setPendingRetry] = useState<(() => Promise<void>) | null>(null);

  function pushQuery(
    next: Partial<{ search: string; status: string; roleCode: string; page: number }>
  ) {
    router.push(buildUsersUrl({ search, status, roleCode }, next));
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Pengguna"
        description="Kelola akun pengurus, penugasan peran, sandi sementara, 2FA, dan sesi aktif."
        icon={<Users className="h-5 w-5" />}
        actions={
          canCreate ? (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Tambah Pengguna
            </Button>
          ) : undefined
        }
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          pushQuery({ page: 1 });
        }}
        className="flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-white p-4"
      >
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
          <input
            type="search"
            aria-label="Cari username, nama, atau email"
            placeholder="Cari username, nama, atau email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-md border border-stone-300 py-2 pl-9 pr-3 text-sm focus:border-emerald-700 focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter status akun"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            pushQuery({ status: e.target.value, page: 1 });
          }}
          className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-700"
        >
          <option value="ALL">Semua Status</option>
          <option value="ACTIVE">Aktif</option>
          <option value="DISABLED">Nonaktif</option>
        </select>
        <select
          aria-label="Filter peran"
          value={roleCode}
          onChange={(e) => {
            setRoleCode(e.target.value);
            pushQuery({ roleCode: e.target.value, page: 1 });
          }}
          className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-700"
        >
          <option value="ALL">Semua Peran</option>
          {roles.map((r) => (
            <option key={r.code} value={r.code}>
              {r.name}
            </option>
          ))}
        </select>
        <Button type="submit" variant="secondary">
          Terapkan
        </Button>
      </form>

      <DataTable
        columns={USER_TABLE_COLUMNS}
        data={result.items}
        keyExtractor={(u) => u.id}
        emptyMessage="Belum ada akun pengguna yang cocok dengan filter."
        pagination={{
          currentPage: result.page,
          totalPages: result.totalPages,
          totalItems: result.totalItems,
          pageSize: result.pageSize,
          onPageChange: (page) => pushQuery({ page }),
        }}
      />

      <CreateUserDialog
        open={createOpen}
        roles={roles}
        canManageSuperAdmin={canManageSuperAdmin}
        onClose={() => setCreateOpen(false)}
        onCreated={(data) => {
          setTempCreds(data);
          router.refresh();
        }}
        onRequireReauth={(retry) => setPendingRetry(() => retry)}
      />

      <TempPasswordDialog
        username={tempCreds?.username ?? ""}
        tempPassword={tempCreds?.tempPassword ?? null}
        onClose={() => setTempCreds(null)}
      />

      <ReauthDialog
        open={Boolean(pendingRetry)}
        onClose={() => setPendingRetry(null)}
        onReauthenticate={onReauthenticate}
        onSuccess={async () => {
          const fn = pendingRetry;
          setPendingRetry(null);
          if (fn) await fn();
        }}
      />
    </div>
  );
}
