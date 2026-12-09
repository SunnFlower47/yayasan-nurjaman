"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookMarked } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/shared/Button";
import { DatePicker } from "@/components/shared/DatePicker";
import { Select } from "@/components/shared/Select";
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
        breadcrumb={[
          { label: "Ringkasan", href: "/admin" },
          { label: "Keuangan", href: "/admin/keuangan/transaksi" },
          { label: "Buku Besar" },
        ]}
        title="Buku Besar per Akun (General Ledger)"
        description="Mutasi terposting per akun beserta saldo berjalan presisi BigInt Rupiah (hanya baca)."
        icon={<BookMarked className="h-5 w-5" aria-hidden="true" />}
      />

      <form
        onSubmit={handleFilter}
        className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-card p-5"
      >
        <div className="min-w-[240px] flex-1">
          <Select
            label="Akun"
            ariaLabel="Pilih akun buku besar"
            value={accountId}
            onValueChange={setAccountId}
            options={postable.map((a) => ({
              value: a.id,
              label: `${a.code} — ${a.name}`,
            }))}
          />
        </div>
        <div className="w-44">
          <DatePicker label="Dari" value={start} onChange={setStart} />
        </div>
        <div className="w-44">
          <DatePicker label="Sampai" value={end} onChange={setEnd} />
        </div>
        <Button type="submit" variant="secondary" size="sm">
          Tampilkan
        </Button>
      </form>

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-left text-xs">
          <thead className="bg-muted/60 border-b border-border text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5">Tanggal</th>
              <th className="px-4 py-2.5">No. Jurnal</th>
              <th className="px-4 py-2.5">Uraian</th>
              <th className="px-4 py-2.5 text-right">Debit</th>
              <th className="px-4 py-2.5 text-right">Kredit</th>
              <th className="px-4 py-2.5 text-right">Saldo Berjalan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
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
                      className="text-primary hover:underline"
                    >
                      {r.entryNo ?? "-"}
                    </Link>
                  </td>
                  <td className="px-4 py-2">{r.description}</td>
                  <td className="px-4 py-2 text-right font-mono tabular-nums">
                    {formatRupiah(r.debit)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono tabular-nums">
                    {formatRupiah(r.credit)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono font-semibold tabular-nums">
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
