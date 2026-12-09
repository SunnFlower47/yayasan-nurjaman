"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, FileSpreadsheet, Upload } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button, getButtonClasses } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import { LoadingActionDialog } from "@/components/shared/LoadingActionDialog";
import {
  ReauthDialog,
  type ReauthenticateHandler,
} from "@/components/shared/ReauthDialog";
import {
  confirmMemberCsvAction,
  previewMemberCsvAction,
} from "../actions/member-csv.action";
import type { CsvImportPreviewResult, ExecutedImportResult } from "../types";
import { MemberImportPreview } from "./MemberImportPreview";

interface MemberImportViewProps {
  onReauthenticate: ReauthenticateHandler;
  hideHeader?: boolean | undefined;
}

export function MemberImportView({
  onReauthenticate,
  hideHeader,
}: MemberImportViewProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<CsvImportPreviewResult | null>(null);
  const [result, setResult] = useState<ExecutedImportResult | null>(null);
  const [busyMode, setBusyMode] = useState<"preview" | "confirm" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingRetry, setPendingRetry] = useState<(() => Promise<void>) | null>(null);

  async function runPreview(file: File) {
    setBusyMode("preview");
    setError(null);
    setResult(null);
    const fd = new FormData();
    fd.set("file", file);
    const res = await previewMemberCsvAction(fd);
    setBusyMode(null);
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
    setBusyMode("confirm");
    setError(null);
    const fd = new FormData();
    fd.set("file", selectedFile);
    const res = await confirmMemberCsvAction(fd);
    setBusyMode(null);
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

  const busy = busyMode !== null;

  return (
    <div className="space-y-6">
      {!hideHeader && (
        <PageHeader
          breadcrumb={[
            { label: "Ringkasan", href: "/admin" },
            { label: "Data Anggota", href: "/admin/anggota" },
            { label: "Impor CSV" },
          ]}
          title="Impor Data Anggota (CSV)"
          description="Unggah CSV sesuai templat resmi. Nomor anggota diterbitkan berurutan otomatis dan NIK langsung dienkripsi."
          icon={<FileSpreadsheet className="h-5 w-5" aria-hidden="true" />}
          actions={
            <>
              <Link
                href="/admin/anggota"
                className={getButtonClasses({ variant: "outline", size: "sm" })}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Kembali ke Daftar
              </Link>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  window.location.assign("/admin/anggota/ekspor?format=template")
                }
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Unduh Templat CSV
              </Button>
            </>
          }
        />
      )}

      {error && <Alert variant="danger">{error}</Alert>}
      {result && (
        <Alert variant="success" title="Impor Selesai">
          Batch ID: <span className="font-mono">{result.batchId}</span>. Berhasil:{" "}
          <strong>{result.successRows}</strong>, dilewati/galat:{" "}
          <strong>{result.failedRows}</strong>.
        </Alert>
      )}

      <div className="space-y-3 rounded-lg border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Kolom wajib: <code>full_name</code> dan <code>joined_on</code> (YYYY-MM-DD).
            Maksimal 5 MB dan 5.000 baris data per impor. Baris ber-NIK duplikat tidak
            akan menimpa data aktif.
          </p>
          {hideHeader && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                window.location.assign("/admin/anggota/ekspor?format=template")
              }
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Unduh Templat CSV
            </Button>
          )}
        </div>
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
            className="text-sm text-foreground file:mr-3 file:rounded-md file:border file:border-border file:bg-neutral-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-foreground hover:file:bg-neutral-100"
          />
          {selectedFile && !preview && (
            <Button
              variant="secondary"
              size="sm"
              isLoading={busy}
              onClick={() => void runPreview(selectedFile)}
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Periksa Pratinjau
            </Button>
          )}
        </div>
      </div>

      {preview && (
        <MemberImportPreview
          preview={preview}
          busy={busy}
          onConfirm={() => void runConfirm()}
        />
      )}

      <LoadingActionDialog
        open={busy}
        title={
          busyMode === "confirm"
            ? "Mengimpor Data Anggota..."
            : "Memvalidasi Berkas CSV..."
        }
        description="Sistem sedang memeriksa baris, mengenkripsi NIK, dan menyiapkan pratinjau. Mohon tidak menutup halaman ini."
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
