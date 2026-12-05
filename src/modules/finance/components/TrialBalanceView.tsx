"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Scale } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/shared/Button";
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
      <PageHeader
        title="Neraca Saldo (Trial Balance)"
        description="Ikhtisar saldo akun terposting (hanya baca) untuk ditinjau akuntan."
        icon={<Scale className="h-5 w-5" />}
        actions={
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
            <input
              type="date"
              aria-label="Per tanggal neraca saldo"
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
              className="rounded-md border border-stone-300 px-2.5 py-1.5 text-xs"
            />
            <Button type="submit" variant="secondary" size="sm">
              Perbarui
            </Button>
          </form>
        }
      />

      <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-stone-200 bg-stone-50 text-stone-600">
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
          <tbody className="divide-y divide-stone-100">
            {report.rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-stone-500">
                  Belum ada mutasi akuntansi terposting.
                </td>
              </tr>
            ) : (
              report.rows.map((r) => (
                <tr key={r.accountId}>
                  <td className="px-4 py-2 font-mono">{r.code}</td>
                  <td className="px-4 py-2 font-medium">{r.name}</td>
                  <td className="px-4 py-2 font-mono text-stone-500">{r.type}</td>
                  <td className="px-4 py-2 text-right font-mono">
                    {formatRupiah(r.debitTotal)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono">
                    {formatRupiah(r.creditTotal)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono font-semibold">
                    {formatRupiah(r.closingDebit)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono font-semibold">
                    {formatRupiah(r.closingCredit)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot className="border-t-2 border-stone-300 bg-stone-50 font-bold">
            <tr>
              <td colSpan={3} className="px-4 py-2.5 text-right">
                TOTAL ({report.isBalanced ? "SEIMBANG" : "TIDAK SEIMBANG"})
              </td>
              <td className="px-4 py-2.5 text-right font-mono">
                {formatRupiah(report.totalDebit)}
              </td>
              <td className="px-4 py-2.5 text-right font-mono">
                {formatRupiah(report.totalCredit)}
              </td>
              <td className="px-4 py-2.5 text-right font-mono text-emerald-800">
                {formatRupiah(report.totalClosingDebit)}
              </td>
              <td className="px-4 py-2.5 text-right font-mono text-emerald-800">
                {formatRupiah(report.totalClosingCredit)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
