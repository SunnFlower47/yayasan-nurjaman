"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { IdCard, Plus, UsersRound } from "lucide-react";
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
import { MemberFilterBar } from "./MemberFilterBar";
import { CreateMemberDialog } from "./CreateMemberDialog";

interface MemberTableViewProps {
  result: PaginatedMembersResult;
  positions: MemberPositionItem[];
  filters: { search: string; status: string; positionId: string; ktaStatus: string };
  canCreate: boolean;
  notIssuedKtaCount: number;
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
  notIssuedKtaCount,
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
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                pushQuery({
                  ktaStatus: filters.ktaStatus === "NOT_ISSUED" ? "ALL" : "NOT_ISSUED",
                  page: 1,
                })
              }
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                filters.ktaStatus === "NOT_ISSUED"
                  ? "border-amber-500 bg-amber-100 text-amber-900"
                  : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
              }`}
            >
              <IdCard className="h-3.5 w-3.5" />
              Belum Punya KTA: {notIssuedKtaCount}
            </button>
            {canCreate && (
              <Button onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" /> Tambah Anggota
              </Button>
            )}
          </div>
        }
      />

      <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-4">
        <MemberFilterBar
          search={search}
          onSearchChange={setSearch}
          filters={filters}
          positions={positions}
          onPushQuery={pushQuery}
        />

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
