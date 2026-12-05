"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, ReceiptText } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/shared/Button";
import { formatRupiah } from "@/lib/money";
import { TransactionCreateDialog } from "./TransactionCreateDialog";
import type {
  CashBankAccountItem,
  FinancialTransactionItem,
  PartyItem,
  RestrictedFundItem,
  TransactionCategoryItem,
  TransactionStatusValue,
} from "../types";

const STATUS_BADGES: Record<TransactionStatusValue, string> = {
  DRAFT: "bg-stone-100 text-stone-700",
  PENDING_APPROVAL: "bg-amber-100 text-amber-800",
  APPROVED: "bg-sky-100 text-sky-800",
  POSTED: "bg-emerald-100 text-emerald-800",
  REJECTED: "bg-rose-100 text-rose-800",
  VOID: "bg-zinc-200 text-zinc-700 line-through",
};

export function TransactionsView({
  transactions,
  cashBanks,
  categories,
  parties,
  restrictedFunds = [],
  canCreate,
}: {
  transactions: FinancialTransactionItem[];
  cashBanks: CashBankAccountItem[];
  categories: TransactionCategoryItem[];
  parties: PartyItem[];
  restrictedFunds?: RestrictedFundItem[];
  canCreate: boolean;
}) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [openCreate, setOpenCreate] = useState(false);

  const visible =
    statusFilter === "ALL"
      ? transactions
      : transactions.filter((t) => t.status === statusFilter);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Transaksi Operasional Keuangan"
        description="Catat pemasukan, pengeluaran, dan transfer antar kas/bank dengan alur persetujuan dan bukti privat."
        actions={
          canCreate ? (
            <Button onClick={() => setOpenCreate(true)}>
              <Plus className="mr-1.5 h-4 w-4" /> Catat Transaksi
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ["ALL", "Semua"],
            ["DRAFT", "Draf"],
            ["PENDING_APPROVAL", "Menunggu Approval"],
            ["APPROVED", "Disetujui"],
            ["POSTED", "Posted"],
            ["REJECTED", "Ditolak"],
            ["VOID", "Void"],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setStatusFilter(val)}
            className={`rounded-md px-3 py-1 text-xs font-medium ${
              statusFilter === val
                ? "bg-stone-900 text-white"
                : "bg-stone-100 text-stone-700 hover:bg-stone-200"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
          <ReceiptText className="mx-auto mb-2 h-6 w-6 text-stone-400" />
          Belum ada transaksi keuangan pada filter status ini.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs text-stone-600">
              <tr>
                <th className="px-4 py-3">Tanggal & No. Bukti</th>
                <th className="px-4 py-3">Jenis & Kategori</th>
                <th className="px-4 py-3">Rekening & Uraian</th>
                <th className="px-4 py-3 text-right">Nominal</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {visible.map((t) => (
                <tr key={t.id} className="hover:bg-stone-50">
                  <td className="px-4 py-3">
                    <div className="font-mono text-xs text-stone-500">{t.txnDate}</div>
                    <div className="font-semibold text-stone-900">
                      {t.txnNo ?? "(Draf)"}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-xs font-semibold text-stone-700">{t.type}</div>
                    <div className="text-xs text-stone-500">
                      {t.categoryName ??
                        (t.counterAccountName ? `Ke ${t.counterAccountName}` : "-")}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-stone-900">{t.description}</div>
                    <div className="text-xs text-stone-500">
                      {t.cashBankAccountName}
                      {t.partyName ? ` • ${t.partyName}` : ""}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold text-stone-900">
                    {formatRupiah(t.amount)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        STATUS_BADGES[t.status]
                      }`}
                    >
                      {t.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/keuangan/transaksi/${t.id}`}
                      className="text-xs font-semibold text-emerald-700 hover:underline"
                    >
                      Kelola Detail
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <TransactionCreateDialog
        open={openCreate}
        cashBanks={cashBanks}
        categories={categories}
        parties={parties}
        restrictedFunds={restrictedFunds}
        onClose={() => setOpenCreate(false)}
        onCreated={() => router.refresh()}
      />
    </div>
  );
}
