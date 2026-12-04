"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, UsersRound } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable } from "@/components/shared/DataTable";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import { searchMemberByNikAction } from "../actions/member-nik.action";
import type {
  MemberPositionItem,
  MemberSummaryItem,
  PaginatedMembersResult,
} from "../types";
import { MEMBER_TABLE_COLUMNS } from "./member-table-columns";
import { CreateMemberDialog } from "./CreateMemberDialog";

interface MemberTableViewProps {
  result: PaginatedMembersResult;
  positions: MemberPositionItem[];
  filters: { search: string; status: string; positionId: string; ktaStatus: string };
  canCreate: boolean;
}

function buildMembersUrl(
  base: { search: string; status: string; positionId: string; ktaStatus: string },
  next: Partial<{
    search: string;
    status: string;
    positionId: string;
    ktaStatus: string;
    page: number;
  }>
): string {
  const params = new URLSearchParams();
  const entries: Array<[string, string, string]> = [
    ["search", (next.search ?? base.search).trim(), ""],
    ["status", next.status ?? base.status, "ALL"],
    ["positionId", next.positionId ?? base.positionId, "ALL"],
    ["ktaStatus", next.ktaStatus ?? base.ktaStatus, "ALL"],
    ["page", String(next.page ?? 1), "1"],
  ];
  for (const [k, v, emptyVal] of entries) {
    if (v && v !== emptyVal) params.set(k, v);
  }
  const qs = params.toString();
  return qs ? `/admin/anggota?${qs}` : "/admin/anggota";
}

export function MemberTableView({
  result,
  positions,
  filters,
  canCreate,
}: MemberTableViewProps) {
  const router = useRouter();
  const [search, setSearch] = useState(filters.search);
  const [nikInput, setNikInput] = useState("");
  const [nikMatches, setNikMatches] = useState<MemberSummaryItem[] | null>(null);
  const [nikFeedback, setNikFeedback] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  function pushQuery(
    next: Partial<{
      search: string;
      status: string;
      positionId: string;
      ktaStatus: string;
      page: number;
    }>
  ) {
    setNikMatches(null);
    setNikFeedback(null);
    router.push(buildMembersUrl({ ...filters, search }, next));
  }

  async function handleNikSearch(e: React.FormEvent) {
    e.preventDefault();
    setNikFeedback(null);
    const trimmed = nikInput.trim();
    if (!trimmed) {
      setNikMatches(null);
      return;
    }
    const res = await searchMemberByNikAction(trimmed);
    if (!res.success) {
      setNikFeedback(res.error ?? "Gagal mencari NIK.");
      return;
    }
    setNikMatches(res.data ? [res.data] : []);
    if (!res.data)
      setNikFeedback("Tidak ada anggota aktif yang cocok dengan NIK tersebut.");
  }

  const shownItems = nikMatches ?? result.items;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Data Anggota Yayasan"
        description="Direktori anggota & pengurus internal terenkripsi (privasi non-publik secara bawaan)."
        icon={<UsersRound className="h-5 w-5" />}
        actions={
          canCreate ? (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" /> Tambah Anggota
            </Button>
          ) : undefined
        }
      />

      <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            pushQuery({ page: 1 });
          }}
          className="flex flex-wrap items-center gap-3"
        >
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
            <input
              type="search"
              aria-label="Cari nama atau nomor anggota"
              placeholder="Cari nama atau nomor (misal: ANG-00001)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-md border border-stone-300 py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <select
            aria-label="Filter status anggota"
            value={filters.status}
            onChange={(e) => pushQuery({ status: e.target.value, page: 1 })}
            className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-700"
          >
            <option value="ALL">Semua Status</option>
            <option value="ACTIVE">Aktif</option>
            <option value="INACTIVE">Nonaktif</option>
            <option value="RESIGNED">Mengundurkan Diri</option>
          </select>
          <select
            aria-label="Filter jabatan"
            value={filters.positionId}
            onChange={(e) => pushQuery({ positionId: e.target.value, page: 1 })}
            className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-700"
          >
            <option value="ALL">Semua Jabatan</option>
            {positions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter status KTA"
            value={filters.ktaStatus}
            onChange={(e) => pushQuery({ ktaStatus: e.target.value, page: 1 })}
            className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-700"
          >
            <option value="ALL">Semua KTA</option>
            <option value="NOT_ISSUED">Belum Dibuat</option>
            <option value="ISSUED">Sudah Terbit</option>
          </select>
          <Button type="submit" variant="secondary">
            Terapkan
          </Button>
        </form>

        <form
          onSubmit={(e) => void handleNikSearch(e)}
          className="flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3"
        >
          <input
            type="password"
            inputMode="numeric"
            maxLength={16}
            aria-label="Cari NIK persis 16 digit"
            placeholder="Cari NIK persis (16 digit, dikirim aman tanpa URL)..."
            value={nikInput}
            onChange={(e) => setNikInput(e.target.value)}
            className="min-w-[260px] flex-1 rounded-md border border-stone-300 px-3 py-1.5 text-sm"
          />
          <Button type="submit" variant="outline" size="sm">
            Cari NIK Persis
          </Button>
          {nikMatches !== null && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setNikInput("");
                setNikMatches(null);
                setNikFeedback(null);
              }}
            >
              Reset NIK
            </Button>
          )}
        </form>

        {nikFeedback && <Alert variant="info">{nikFeedback}</Alert>}
      </div>

      <DataTable
        columns={MEMBER_TABLE_COLUMNS}
        data={shownItems}
        keyExtractor={(m) => m.id}
        emptyMessage="Belum ada data anggota sesuai filter."
        pagination={
          nikMatches === null
            ? {
                currentPage: result.page,
                totalPages: result.totalPages,
                totalItems: result.totalItems,
                pageSize: result.pageSize,
                onPageChange: (page) => pushQuery({ page }),
              }
            : undefined
        }
      />

      <CreateMemberDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => router.refresh()}
      />
    </div>
  );
}
