"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookMarked } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/shared/Button";
import { formatRupiah } from "@/lib/money";
import type { ChartOfAccountItem, LedgerMutationRow } from "../types";

export function GeneralLedgerView({
  accounts,
  selectedAccountId,
  startDate,
  endDate,
  rows,
}: {
  accounts: ChartOfAccountItem[];
  selectedAccountId: string;
  startDate: string;
  endDate: string;
  rows: LedgerMutationRow[];
}) {
  const router = useRouter();
  const [accountId, setAccountId] = useState(selectedAccountId);
  const [start, setStart] = useState(startDate);
  const [end, setEnd] = useState(endDate);

  const postable = accounts.filter((a) => a.isPostable);

  function handleFilter(e: React.FormEvent) {
    e.preventDefault();
    const qs = new URLSearchParams();
    if (accountId) qs.set("accountId", accountId);
    if (start) qs.set("startDate", start);
    if (end) qs.set("endDate", end);
    router.push(`/admin/keuangan/buku-besar?${qs.toString()}`);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Buku Besar per Akun (General Ledger)"
        description="Mutasi terposting per akun beserta saldo berjalan presisi BigInt Rupiah (hanya baca)."
        icon={<BookMarked className="h-5 w-5" />}
      />

      <form
        onSubmit={handleFilter}
        className="flex flex-wrap items-end gap-3 rounded-xl border border-stone-200 bg-white p-4"
      >
        <div className="min-w-[240px] flex-1">
          <label className="mb-1 block text-xs font-medium text-stone-700">Akun</label>
          <select
            aria-label="Pilih akun buku besar"
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            className="w-full rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm"
          >
            {postable.map((a) => (
              <option key={a.id} value={a.id}>
                {a.code} — {a.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-stone-700">Dari</label>
          <input
            type="date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            className="rounded-md border border-stone-300 px-3 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-stone-700">Sampai</label>
          <input
            type="date"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            className="rounded-md border border-stone-300 px-3 py-1.5 text-sm"
          />
        </div>
        <Button type="submit" variant="secondary" size="sm">
          Tampilkan
        </Button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-stone-200 bg-stone-50 text-stone-600">
            <tr>
              <th className="px-4 py-2.5">Tanggal</th>
              <th className="px-4 py-2.5">No. Jurnal</th>
              <th className="px-4 py-2.5">Uraian</th>
              <th className="px-4 py-2.5 text-right">Debit</th>
              <th className="px-4 py-2.5 text-right">Kredit</th>
              <th className="px-4 py-2.5 text-right">Saldo Berjalan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-stone-500">
                  Belum ada mutasi buku besar pada rentang akun ini.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.lineId}>
                  <td className="px-4 py-2 font-mono">{r.entryDate}</td>
                  <td className="px-4 py-2 font-mono">
                    <Link
                      href={`/admin/keuangan/jurnal/${r.entryId}`}
                      className="text-emerald-800 hover:underline"
                    >
                      {r.entryNo ?? "-"}
                    </Link>
                  </td>
                  <td className="px-4 py-2">{r.description}</td>
                  <td className="px-4 py-2 text-right font-mono">
                    {formatRupiah(r.debit)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono">
                    {formatRupiah(r.credit)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono font-semibold">
                    {formatRupiah(r.runningBalance)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
