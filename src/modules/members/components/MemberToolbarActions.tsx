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
import { Button, getButtonClasses } from "@/components/shared/Button";

interface MemberToolbarActionsProps {
  filters: { search: string; status: string; positionId: string; ktaStatus: string };
  notIssuedKtaCount: number;
  canCreate: boolean;
  canImport: boolean;
  canExport: boolean;
  canViewNik: boolean;
  onToggleNotIssued: () => void;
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
  onExportWithNik,
}: MemberToolbarActionsProps) {
  const qs = buildFilterSearchParams(filters);
  const exportHref = qs ? `/admin/anggota/ekspor?${qs}` : "/admin/anggota/ekspor";
  const printHref = qs ? `/admin/anggota/cetak?${qs}` : "/admin/anggota/cetak";
  const ktaActive = filters.ktaStatus === "NOT_ISSUED";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant={ktaActive ? "secondary" : "outline"}
        size="sm"
        onClick={onToggleNotIssued}
        className={
          ktaActive
            ? "border-amber-400 bg-warning-surface text-yellow-900"
            : "bg-warning-surface/70 border-warning-border text-yellow-900 hover:bg-warning-surface"
        }
      >
        <IdCard className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="tabular-nums">Belum Punya KTA: {notIssuedKtaCount}</span>
      </Button>

      {canImport && (
        <Link
          href="/admin/anggota/impor"
          className={getButtonClasses({ variant: "outline", size: "sm" })}
        >
          <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
          Impor CSV
        </Link>
      )}

      {canExport && (
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.location.assign(exportHref)}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Ekspor CSV
          </Button>
          {canViewNik && (
            <Button variant="outline" size="sm" onClick={onExportWithNik}>
              <ShieldAlert className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
              Ekspor + NIK
            </Button>
          )}
          <Link
            href={printHref}
            className={getButtonClasses({ variant: "outline", size: "sm" })}
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Cetak Daftar
          </Link>
        </>
      )}

      {canCreate && (
        <Link
          href="/admin/anggota/tambah"
          className={getButtonClasses({ variant: "primary", size: "sm" })}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Anggota
        </Link>
      )}
    </div>
  );
}
