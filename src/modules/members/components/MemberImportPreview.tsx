"use client";

import React from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { DataTable, type ColumnDef } from "@/components/shared/DataTable";
import type { CsvImportPreviewResult, CsvImportPreviewRow } from "../types";

const PREVIEW_COLUMNS: ColumnDef<CsvImportPreviewRow>[] = [
  {
    key: "rowNumber",
    header: "Baris",
    render: (row) => (
      <span className="font-mono text-xs tabular-nums">{row.rowNumber}</span>
    ),
  },
  {
    key: "fullName",
    header: "Nama Lengkap",
    render: (row) => <span className="font-medium text-foreground">{row.fullName}</span>,
  },
  {
    key: "joinedOn",
    header: "Tgl Bergabung",
    render: (row) => (
      <span className="font-mono text-xs tabular-nums text-muted-foreground">
        {row.joinedOn}
      </span>
    ),
  },
  {
    key: "maskedNik",
    header: "NIK (Tersamar)",
    render: (row) => (
      <span className="font-mono text-xs tabular-nums text-muted-foreground">
        {row.maskedNik ?? "-"}
      </span>
    ),
  },
  {
    key: "ktaNo",
    header: "No. KTA",
    render: (row) => (
      <span className="font-mono text-xs tabular-nums">{row.ktaNo ?? "-"}</span>
    ),
  },
  {
    key: "valid",
    header: "Status",
    render: (row) =>
      row.valid ? (
        <StatusBadge variant="success">Siap Impor</StatusBadge>
      ) : (
        <StatusBadge variant="danger">{row.errorMessage ?? "Galat"}</StatusBadge>
      ),
  },
];

export function MemberImportPreview({
  preview,
  busy,
  onConfirm,
}: {
  preview: CsvImportPreviewResult;
  busy: boolean;
  onConfirm: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-5">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Pratinjau: {preview.fileName}
          </h2>
          <p className="text-xs tabular-nums text-muted-foreground">
            Total {preview.totalRows} baris · Valid:{" "}
            <strong className="text-primary-800">{preview.validCount}</strong> · Galat:{" "}
            <strong className="text-red-700">{preview.errorCount}</strong>
          </p>
        </div>
        {preview.validCount > 0 && (
          <Button isLoading={busy} onClick={onConfirm}>
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Konfirmasi Impor {preview.validCount} Anggota
          </Button>
        )}
      </div>

      <DataTable
        columns={PREVIEW_COLUMNS}
        data={preview.previewRows.slice(0, 200)}
        keyExtractor={(r) => String(r.rowNumber)}
        density="dense"
        emptyMessage="Berkas CSV tidak berisi baris data."
      />
    </div>
  );
}
