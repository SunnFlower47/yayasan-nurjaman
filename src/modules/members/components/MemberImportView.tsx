"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Download, FileSpreadsheet, Upload } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import {
  ReauthDialog,
  type ReauthenticateHandler,
} from "@/components/shared/ReauthDialog";
import {
  confirmMemberCsvAction,
  previewMemberCsvAction,
} from "../actions/member-csv.action";
import type { CsvImportPreviewResult, ExecutedImportResult } from "../types";

interface MemberImportViewProps {
  onReauthenticate: ReauthenticateHandler;
}

function ImportPreviewSection({
  preview,
  busy,
  onConfirm,
}: {
  preview: CsvImportPreviewResult;
  busy: boolean;
  onConfirm: () => void;
}) {
  return (
    <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-stone-900">
            Pratinjau: {preview.fileName}
          </h2>
          <p className="text-xs text-stone-600">
            Total {preview.totalRows} baris · Valid:{" "}
            <strong className="text-emerald-700">{preview.validCount}</strong> · Galat:{" "}
            <strong className="text-red-700">{preview.errorCount}</strong>
          </p>
        </div>
        {preview.validCount > 0 && (
          <Button isLoading={busy} onClick={onConfirm}>
            <CheckCircle2 className="h-4 w-4" /> Konfirmasi Impor {preview.validCount}{" "}
            Anggota
          </Button>
        )}
      </div>

      <div className="max-h-80 overflow-auto rounded-lg border border-stone-200">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-stone-50 text-stone-600">
            <tr>
              <th className="px-3 py-2">Baris</th>
              <th className="px-3 py-2">Nama Lengkap</th>
              <th className="px-3 py-2">Tgl Bergabung</th>
              <th className="px-3 py-2">NIK (Tersamar)</th>
              <th className="px-3 py-2">No. KTA</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {preview.previewRows.slice(0, 200).map((row) => (
              <tr key={row.rowNumber} className={row.valid ? "" : "bg-red-50/40"}>
                <td className="px-3 py-2 font-mono">{row.rowNumber}</td>
                <td className="px-3 py-2 font-medium">{row.fullName}</td>
                <td className="px-3 py-2 font-mono">{row.joinedOn}</td>
                <td className="px-3 py-2 font-mono">{row.maskedNik ?? "-"}</td>
                <td className="px-3 py-2 font-mono">{row.ktaNo ?? "-"}</td>
                <td className="px-3 py-2">
                  {row.valid ? (
                    <span className="font-medium text-emerald-700">Siap Impor</span>
                  ) : (
                    <span className="text-red-700">{row.errorMessage}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function MemberImportView({ onReauthenticate }: MemberImportViewProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<CsvImportPreviewResult | null>(null);
  const [result, setResult] = useState<ExecutedImportResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingRetry, setPendingRetry] = useState<(() => Promise<void>) | null>(null);

  async function runPreview(file: File) {
    setBusy(true);
    setError(null);
    setResult(null);
    const fd = new FormData();
    fd.set("file", file);
    const res = await previewMemberCsvAction(fd);
    setBusy(false);
    if (res.requiresReauth) {
      setPendingRetry(() => () => runPreview(file));
      return;
    }
    if (!res.success || !res.data) {
      setPreview(null);
      setError(res.error ?? "Gagal memvalidasi CSV.");
      return;
    }
    setPreview(res.data);
  }

  async function runConfirm() {
    if (!selectedFile) return;
    setBusy(true);
    setError(null);
    const fd = new FormData();
    fd.set("file", selectedFile);
    const res = await confirmMemberCsvAction(fd);
    setBusy(false);
    if (res.requiresReauth) {
      setPendingRetry(() => () => runConfirm());
      return;
    }
    if (!res.success || !res.data) {
      setError(res.error ?? "Gagal mengimpor CSV.");
      return;
    }
    setResult(res.data);
    setPreview(null);
  }

  return (
    <div className="space-y-6">
      <Link
        href="/admin/anggota"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
      >
        <ArrowLeft className="h-4 w-4" /> Kembali ke Daftar Anggota
      </Link>

      <PageHeader
        title="Impor Data Anggota (CSV)"
        description="Unggah CSV sesuai templat resmi. Nomor anggota diterbitkan berurutan otomatis dan NIK langsung dienkripsi."
        icon={<FileSpreadsheet className="h-5 w-5" />}
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              window.location.assign("/admin/anggota/ekspor?format=template")
            }
          >
            <Download className="h-4 w-4" /> Unduh Templat CSV
          </Button>
        }
      />

      {error && <Alert variant="danger">{error}</Alert>}
      {result && (
        <Alert variant="success">
          Impor selesai (Batch ID: <span className="font-mono">{result.batchId}</span>).
          Berhasil: <strong>{result.successRows}</strong>, dilewati/galat:{" "}
          <strong>{result.failedRows}</strong>.
        </Alert>
      )}

      <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-5">
        <p className="text-xs text-stone-600">
          Kolom wajib: <code>full_name</code> dan <code>joined_on</code> (YYYY-MM-DD).
          Maksimal 5 MB dan 5.000 baris data per impor. Baris ber-NIK duplikat tidak akan
          menimpa data aktif.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="file"
            accept=".csv,text/csv"
            aria-label="Pilih berkas CSV anggota"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setSelectedFile(f);
              setPreview(null);
              setError(null);
              if (f) void runPreview(f);
            }}
            className="text-sm text-stone-700"
          />
          {selectedFile && !preview && (
            <Button
              variant="secondary"
              size="sm"
              isLoading={busy}
              onClick={() => void runPreview(selectedFile)}
            >
              <Upload className="h-4 w-4" /> Periksa Pratinjau
            </Button>
          )}
        </div>
      </div>

      {preview && (
        <ImportPreviewSection
          preview={preview}
          busy={busy}
          onConfirm={() => void runConfirm()}
        />
      )}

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
