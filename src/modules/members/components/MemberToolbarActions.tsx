"use client";

import React from "react";
import Link from "next/link";
import {
  Download,
  FileSpreadsheet,
  IdCard,
  Plus,
  Printer,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/shared/Button";

interface MemberToolbarActionsProps {
  filters: { search: string; status: string; positionId: string; ktaStatus: string };
  notIssuedKtaCount: number;
  canCreate: boolean;
  canImport: boolean;
  canExport: boolean;
  canViewNik: boolean;
  onToggleNotIssued: () => void;
  onCreate: () => void;
  onExportWithNik: () => void;
}

function buildFilterSearchParams(filters: {
  search: string;
  status: string;
  positionId: string;
  ktaStatus: string;
}): string {
  const p = new URLSearchParams();
  if (filters.search.trim()) p.set("search", filters.search.trim());
  if (filters.status !== "ALL") p.set("status", filters.status);
  if (filters.positionId !== "ALL") p.set("positionId", filters.positionId);
  if (filters.ktaStatus !== "ALL") p.set("ktaStatus", filters.ktaStatus);
  return p.toString();
}

export function MemberToolbarActions({
  filters,
  notIssuedKtaCount,
  canCreate,
  canImport,
  canExport,
  canViewNik,
  onToggleNotIssued,
  onCreate,
  onExportWithNik,
}: MemberToolbarActionsProps) {
  const qs = buildFilterSearchParams(filters);
  const exportHref = qs ? `/admin/anggota/ekspor?${qs}` : "/admin/anggota/ekspor";
  const printHref = qs ? `/admin/anggota/cetak?${qs}` : "/admin/anggota/cetak";
  const ktaActive = filters.ktaStatus === "NOT_ISSUED";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={onToggleNotIssued}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
          ktaActive
            ? "border-amber-500 bg-amber-100 text-amber-900"
            : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
        }`}
      >
        <IdCard className="h-3.5 w-3.5" />
        Belum Punya KTA: {notIssuedKtaCount}
      </button>

      {canImport && (
        <Link
          href="/admin/anggota/impor"
          className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
        >
          <FileSpreadsheet className="h-3.5 w-3.5" /> Impor CSV
        </Link>
      )}

      {canExport && (
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.location.assign(exportHref)}
          >
            <Download className="h-3.5 w-3.5" /> Ekspor CSV
          </Button>
          {canViewNik && (
            <Button variant="outline" size="sm" onClick={onExportWithNik}>
              <ShieldAlert className="h-3.5 w-3.5 text-amber-700" /> Ekspor + NIK
            </Button>
          )}
          <Link
            href={printHref}
            className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
          >
            <Printer className="h-3.5 w-3.5" /> Cetak Daftar
          </Link>
        </>
      )}

      {canCreate && (
        <Button onClick={onCreate}>
          <Plus className="h-4 w-4" /> Tambah Anggota
        </Button>
      )}
    </div>
  );
}
