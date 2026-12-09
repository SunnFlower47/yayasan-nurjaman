"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { BookOpen } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import type { CashBankAccountItem, ChartOfAccountItem } from "../types";
import { CashBankSection } from "./CashBankSection";
import { CreateCoaForm } from "./CreateCoaForm";

export function CoaManagerView({
  accounts,
  cashBanks,
  canManage,
}: {
  accounts: ChartOfAccountItem[];
  cashBanks: CashBankAccountItem[];
  canManage: boolean;
}) {
  const router = useRouter();
  const headers = accounts.filter((a) => !a.isPostable);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bagan Akun (Chart of Accounts)"
        description="Struktur akun ISAK 35 (kode & tipe terkunci otomatis setelah dipakai pada jurnal)."
        icon={<BookOpen className="h-5 w-5" />}
      />

      {canManage && (
        <CreateCoaForm parents={headers} onCreated={() => router.refresh()} />
      )}

      <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-stone-200 bg-stone-50 text-stone-600">
            <tr>
              <th className="px-4 py-2.5">Kode</th>
              <th className="px-4 py-2.5">Nama Akun</th>
              <th className="px-4 py-2.5">Tipe</th>
              <th className="px-4 py-2.5">Saldo Normal</th>
              <th className="px-4 py-2.5">Arus Kas / Fungsi</th>
              <th className="px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {accounts.map((acc) => (
              <tr
                key={acc.id}
                className={acc.isPostable ? "" : "bg-stone-50/70 font-semibold"}
              >
                <td className="px-4 py-2 font-mono">{acc.code}</td>
                <td className="px-4 py-2">
                  {acc.parentCode ? "↳ " : ""}
                  {acc.name}
                  {acc.isCashBank && (
                    <span className="ml-2 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                      KAS/BANK
                    </span>
                  )}
                </td>
                <td className="px-4 py-2 font-mono">{acc.type}</td>
                <td className="px-4 py-2 font-mono">{acc.normalBalance}</td>
                <td className="px-4 py-2 text-stone-500">
                  {acc.cashFlowCategory ?? "-"}
                  {acc.expenseFunction ? ` · ${acc.expenseFunction}` : ""}
                </td>
                <td className="px-4 py-2">
                  {acc.usedInJournals ? (
                    <span className="text-stone-500">Terkunci (Dipakai)</span>
                  ) : acc.isPostable ? (
                    <span className="text-emerald-700">Postable</span>
                  ) : (
                    <span className="text-stone-400">Header</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <CashBankSection cashBanks={cashBanks} accounts={accounts} canManage={canManage} />
    </div>
  );
}
