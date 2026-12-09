"use client";

import React, { useState } from "react";
import Link from "next/link";
import { FileSpreadsheet, FileText, Printer, ShieldAlert, Table2 } from "lucide-react";
import { Button, getButtonClasses } from "@/components/shared/Button";
import { Checkbox } from "@/components/shared/Checkbox";
import { Select } from "@/components/shared/Select";

type DocumentExportFormat = "csv" | "xlsx" | "pdf" | "docx";

interface MembersExportTabProps {
  canViewNik: boolean;
  busy: boolean;
  onStartExport: (url: string, fallbackName: string, label: string) => void;
  onCheckExportNikReauth: () => Promise<{
    success: boolean;
    error?: string | undefined;
    requiresReauth?: boolean | undefined;
  }>;
  onRequireReauth: (retry: () => Promise<void>) => void;
  onError: (msg: string) => void;
}

export function MembersExportTab({
  canViewNik,
  busy,
  onStartExport,
  onCheckExportNikReauth,
  onRequireReauth,
  onError,
}: MembersExportTabProps) {
  const [status, setStatus] = useState("ALL");
  const [ktaStatus, setKtaStatus] = useState("ALL");
  const [includeNik, setIncludeNik] = useState(false);

  function buildUrl(fileFormat?: DocumentExportFormat, target = "ekspor") {
    const params = new URLSearchParams();
    if (status !== "ALL") params.set("status", status);
    if (ktaStatus !== "ALL") params.set("ktaStatus", ktaStatus);
    if (includeNik) params.set("includeNik", "true");
    if (fileFormat) params.set("fileFormat", fileFormat);
    const qs = params.toString();
    return qs ? `/admin/anggota/${target}?${qs}` : `/admin/anggota/${target}`;
  }

  async function triggerExport(format: DocumentExportFormat, label: string) {
    if (includeNik) {
      const check = await onCheckExportNikReauth();
      if (check.requiresReauth) {
        onRequireReauth(() => triggerExport(format, label));
        return;
      }
      if (!check.success) {
        onError(check.error ?? "Tidak diizinkan mengekspor NIK penuh.");
        return;
      }
    }
    const tag = new Date().toISOString().slice(0, 10);
    onStartExport(
      buildUrl(format, "ekspor"),
      `anggota-ynbp-${tag}.${format}`,
      `Menyiapkan ${label} Data Anggota`
    );
  }

  return (
    <div className="space-y-5 rounded-lg border border-border bg-card p-6">
      <div>
        <h2 className="font-serif text-lg font-bold text-foreground">
          Ekspor &amp; Cetak Data Anggota
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Unduh direktori anggota dalam format Excel, PDF, Word, CSV, atau buka tampilan
          cetak resmi. NIK default disamarkan demi privasi.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select
          label="Filter Status Keanggotaan"
          value={status}
          onValueChange={setStatus}
          options={[
            { value: "ALL", label: "Semua Status" },
            { value: "ACTIVE", label: "Aktif (ACTIVE)" },
            { value: "INACTIVE", label: "Nonaktif (INACTIVE)" },
            { value: "RESIGNED", label: "Mengundurkan Diri (RESIGNED)" },
          ]}
        />
        <Select
          label="Filter Status KTA"
          value={ktaStatus}
          onValueChange={setKtaStatus}
          options={[
            { value: "ALL", label: "Semua Status KTA" },
            { value: "NOT_ISSUED", label: "Belum Dibuat (NOT_ISSUED)" },
            { value: "IN_PROCESS", label: "Sedang Diproses (IN_PROCESS)" },
            { value: "READY_PICKUP", label: "Selesai, Belum Diambil (READY_PICKUP)" },
            { value: "ISSUED", label: "Sudah Terbit (ISSUED)" },
          ]}
        />
      </div>

      {canViewNik && (
        <div className="rounded-md border border-amber-200 bg-amber-50/70 p-3.5">
          <Checkbox
            checked={includeNik}
            onCheckedChange={setIncludeNik}
            label="Sertakan NIK 16 Digit Penuh (Wajib Re-Autentikasi 2FA 5 Menit)"
            description="Setiap ekspor NIK penuh dicatat di jejak audit dan log keamanan."
          />
        </div>
      )}

      <div className="flex flex-wrap gap-2.5 border-t border-border pt-4">
        <Button
          type="button"
          variant="primary"
          disabled={busy}
          onClick={() => void triggerExport("xlsx", "Excel (.xlsx)")}
        >
          <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
          Unduh Excel (.xlsx)
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={busy}
          onClick={() => void triggerExport("pdf", "PDF (.pdf)")}
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          Unduh PDF (.pdf)
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => void triggerExport("docx", "Word (.docx)")}
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          Unduh Word (.docx)
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => void triggerExport("csv", "CSV (.csv)")}
        >
          <Table2 className="h-4 w-4" aria-hidden="true" />
          Unduh CSV (.csv)
        </Button>
        <Link
          href={buildUrl(undefined, "cetak")}
          className={getButtonClasses({ variant: "outline" })}
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          Cetak Langsung
        </Link>
      </div>

      {includeNik && (
        <p className="flex items-center gap-1.5 text-xs text-amber-800">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Mode NIK penuh aktif: jangan bagikan berkas unduhan ke pihak tidak berwenang.
        </p>
      )}
    </div>
  );
}
