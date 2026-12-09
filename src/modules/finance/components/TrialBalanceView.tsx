"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Printer, Scale } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/shared/Button";
import { DatePicker } from "@/components/shared/DatePicker";
import { formatRupiah } from "@/lib/money";
import type { TrialBalanceReport } from "../types";

export function TrialBalanceView({
  report,
  asOfDate,
}: {
  report: TrialBalanceReport;
  asOfDate: string;
}) {
  const router = useRouter();
  const [dateInput, setDateInput] = useState(asOfDate);

  return (
    <div className="space-y-5">
      <div className="print:hidden">
        <PageHeader
          breadcrumb={[
            { label: "Ringkasan", href: "/admin" },
            { label: "Keuangan", href: "/admin/keuangan/transaksi" },
            { label: "Neraca Saldo" },
          ]}
          title="Neraca Saldo (Trial Balance)"
          description="Ikhtisar saldo akun terposting (hanya baca) untuk ditinjau akuntan."
          icon={<Scale className="h-5 w-5" aria-hidden="true" />}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  router.push(
                    dateInput
                      ? `/admin/keuangan/neraca-saldo?asOfDate=${dateInput}`
                      : "/admin/keuangan/neraca-saldo"
                  );
                }}
                className="flex items-center gap-2"
              >
                <div className="w-40">
                  <DatePicker
                    aria-label="Per tanggal neraca saldo"
                    value={dateInput}
                    onChange={setDateInput}
                  />
                </div>
                <Button type="submit" variant="secondary" size="sm">
                  Perbarui
                </Button>
              </form>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => window.print()}
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                Cetak
              </Button>
            </div>
          }
        />
      </div>

      <div className="hidden print:block">
        <h1 className="font-serif text-lg font-bold">
          Neraca Saldo (Trial Balance){asOfDate ? ` per ${asOfDate}` : ""}
        </h1>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-left text-xs">
          <thead className="bg-muted/60 border-b border-border text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5">Kode</th>
              <th className="px-4 py-2.5">Nama Akun</th>
              <th className="px-4 py-2.5">Tipe</th>
              <th className="px-4 py-2.5 text-right">Mutasi Debit</th>
              <th className="px-4 py-2.5 text-right">Mutasi Kredit</th>
              <th className="px-4 py-2.5 text-right">Saldo Debit</th>
              <th className="px-4 py-2.5 text-right">Saldo Kredit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {report.rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                  Belum ada mutasi akuntansi terposting.
                </td>
              </tr>
            ) : (
              report.rows.map((r) => (
                <tr key={r.accountId}>
                  <td className="px-4 py-2 font-mono">{r.code}</td>
                  <td className="px-4 py-2 font-medium text-foreground">{r.name}</td>
                  <td className="px-4 py-2 font-mono text-muted-foreground">{r.type}</td>
                  <td className="px-4 py-2 text-right font-mono tabular-nums">
                    {formatRupiah(r.debitTotal)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono tabular-nums">
                    {formatRupiah(r.creditTotal)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono font-semibold tabular-nums">
                    {formatRupiah(r.closingDebit)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono font-semibold tabular-nums">
                    {formatRupiah(r.closingCredit)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot className="bg-muted/60 border-t-2 border-border font-bold">
            <tr>
              <td colSpan={3} className="px-4 py-2.5 text-right">
                TOTAL ({report.isBalanced ? "SEIMBANG" : "TIDAK SEIMBANG"})
              </td>
              <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                {formatRupiah(report.totalDebit)}
              </td>
              <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                {formatRupiah(report.totalCredit)}
              </td>
              <td className="px-4 py-2.5 text-right font-mono tabular-nums text-primary">
                {formatRupiah(report.totalClosingDebit)}
              </td>
              <td className="px-4 py-2.5 text-right font-mono tabular-nums text-primary">
                {formatRupiah(report.totalClosingCredit)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
