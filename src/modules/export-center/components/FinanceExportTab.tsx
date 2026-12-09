"use client";

import React, { useState } from "react";
import Link from "next/link";
import { FileSpreadsheet, FileText, Printer, Table2 } from "lucide-react";
import { Button, getButtonClasses } from "@/components/shared/Button";
import { DatePicker } from "@/components/shared/DatePicker";
import { Select } from "@/components/shared/Select";

type DocumentExportFormat = "csv" | "xlsx" | "pdf" | "docx";
type FinanceDataset = "trial_balance" | "journals" | "transactions";

interface FinanceExportTabProps {
  busy: boolean;
  onStartExport: (url: string, fallbackName: string, label: string) => void;
}

const DATASET_LABELS: Record<FinanceDataset, string> = {
  trial_balance: "Neraca Saldo (Trial Balance)",
  journals: "Daftar Jurnal Umum",
  transactions: "Daftar Transaksi Operasional",
};

export function FinanceExportTab({ busy, onStartExport }: FinanceExportTabProps) {
  const [dataset, setDataset] = useState<FinanceDataset>("trial_balance");
  const [asOfDate, setAsOfDate] = useState("");

  function trigger(format: DocumentExportFormat, formatLabel: string) {
    const params = new URLSearchParams({ dataset, fileFormat: format });
    if (dataset === "trial_balance" && asOfDate) params.set("asOfDate", asOfDate);
    const dateTag = new Date().toISOString().slice(0, 10);
    onStartExport(
      `/admin/keuangan/ekspor?${params.toString()}`,
      `${dataset}-${dateTag}.${format}`,
      `Menyiapkan ${formatLabel} ${DATASET_LABELS[dataset]}`
    );
  }

  const printHref =
    dataset === "trial_balance" && asOfDate
      ? `/admin/keuangan/neraca-saldo?asOfDate=${asOfDate}`
      : "/admin/keuangan/neraca-saldo";

  return (
    <div className="space-y-5 rounded-lg border border-border bg-card p-6">
      <div>
        <h2 className="font-serif text-lg font-bold text-foreground">
          Ekspor &amp; Cetak Laporan Keuangan
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Unduh Neraca Saldo, Jurnal Umum, dan Transaksi Operasional dalam format Excel,
          PDF, Word, atau CSV resmi.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select
          label="Jenis Data / Laporan Keuangan"
          value={dataset}
          onValueChange={(v) => setDataset(v as FinanceDataset)}
          options={[
            { value: "trial_balance", label: "Neraca Saldo (Trial Balance)" },
            { value: "journals", label: "Daftar Jurnal Umum" },
            { value: "transactions", label: "Daftar Transaksi Operasional" },
          ]}
        />
        {dataset === "trial_balance" && (
          <DatePicker
            label="Per Tanggal Cut-off (Opsional)"
            value={asOfDate}
            onChange={setAsOfDate}
            helperText="Kosongkan untuk menghitung seluruh jurnal terposting."
          />
        )}
      </div>

      <div className="flex flex-wrap gap-2.5 border-t border-border pt-4">
        <Button
          type="button"
          variant="primary"
          disabled={busy}
          onClick={() => trigger("xlsx", "Excel (.xlsx)")}
        >
          <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
          Unduh Excel (.xlsx)
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={busy}
          onClick={() => trigger("pdf", "PDF (.pdf)")}
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          Unduh PDF (.pdf)
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => trigger("docx", "Word (.docx)")}
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          Unduh Word (.docx)
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => trigger("csv", "CSV (.csv)")}
        >
          <Table2 className="h-4 w-4" aria-hidden="true" />
          Unduh CSV (.csv)
        </Button>
        <Link href={printHref} className={getButtonClasses({ variant: "outline" })}>
          <Printer className="h-4 w-4" aria-hidden="true" />
          Buka Tampilan Cetak
        </Link>
      </div>
    </div>
  );
}
