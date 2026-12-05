"use client";

import React, { useState } from "react";
import { Lock } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { formatRupiah } from "@/lib/money";
import {
  approveBudgetVersionAction,
  upsertBudgetLineAction,
} from "../actions/budget.action";
import type { BudgetVersionItem, ChartOfAccountItem } from "../types";

export function BudgetVersionCard({
  version,
  accounts,
  canManage,
  onFeedback,
  onChanged,
}: {
  version: BudgetVersionItem;
  accounts: ChartOfAccountItem[];
  canManage: boolean;
  onFeedback: (msg: { ok: boolean; text: string }) => void;
  onChanged: () => void;
}) {
  const [accountId, setAccountId] = useState("");
  const [periodNo, setPeriodNo] = useState("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);

  const postable = accounts.filter(
    (a) => a.isPostable && a.isActive && (a.type === "EXPENSE" || a.type === "REVENUE")
  );
  const editable = canManage && version.status === "DRAFT";

  async function handleAddLine(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await upsertBudgetLineAction({
      budgetVersionId: version.id,
      accountId,
      periodNo: periodNo ? Number(periodNo) : null,
      amount: amount || "0",
    });
    setBusy(false);
    onFeedback({
      ok: res.success,
      text: res.success ? "Baris pagu disimpan." : (res.error ?? "Gagal."),
    });
    if (res.success) {
      setAmount("");
      onChanged();
    }
  }

  async function handleApprove() {
    setBusy(true);
    const res = await approveBudgetVersionAction({ budgetVersionId: version.id });
    setBusy(false);
    onFeedback({
      ok: res.success,
      text: res.success
        ? `Anggaran v${version.versionNo} dikunci (APPROVED).`
        : (res.error ?? "Gagal menyetujui anggaran."),
    });
    if (res.success) onChanged();
  }

  return (
    <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
        <div>
          <h3 className="text-base font-semibold text-stone-900">
            {version.name} — Tahun {version.fiscalYearCode} (Revisi v{version.versionNo})
          </h3>
          <p className="text-xs text-stone-500">
            Status: <span className="font-semibold">{version.status}</span> • Total Pagu:{" "}
            <span className="font-mono font-semibold text-stone-800">
              {formatRupiah(version.totalBudget)}
            </span>
          </p>
        </div>
        {editable && (
          <Button size="sm" disabled={busy} onClick={handleApprove}>
            <Lock className="mr-1.5 h-3.5 w-3.5" /> Kunci &amp; Setujui Pagu
          </Button>
        )}
      </div>

      {editable && (
        <form onSubmit={handleAddLine} className="grid grid-cols-1 gap-2 sm:grid-cols-5">
          <label className="text-xs font-medium text-stone-700 sm:col-span-2">
            Akun COA
            <select
              required
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="mt-1 w-full rounded border border-stone-300 px-2 py-1.5 text-xs"
            >
              <option value="">-- Pilih Akun Pendapatan/Beban --</option>
              {postable.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code} — {a.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-medium text-stone-700">
            Bulan (Opsional)
            <input
              type="number"
              min={1}
              max={12}
              value={periodNo}
              onChange={(e) => setPeriodNo(e.target.value)}
              placeholder="Setahun"
              className="mt-1 w-full rounded border border-stone-300 px-2 py-1.5 text-xs"
            />
          </label>
          <div>
            <MoneyInput
              label="Nominal Pagu"
              value={amount}
              onChange={setAmount}
              required
            />
          </div>
          <div className="flex items-end justify-end">
            <Button type="submit" size="sm" disabled={busy}>
              Simpan Pagu
            </Button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-stone-200 bg-stone-50 text-stone-600">
            <tr>
              <th className="px-3 py-2">Akun COA</th>
              <th className="px-3 py-2">Periode</th>
              <th className="px-3 py-2 text-right">Pagu</th>
              <th className="px-3 py-2 text-right">Realisasi</th>
              <th className="px-3 py-2 text-right">Sisa Pagu</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {version.lines.map((ln) => (
              <tr key={ln.id}>
                <td className="px-3 py-2 font-mono">
                  {ln.accountCode} — {ln.accountName}
                </td>
                <td className="px-3 py-2">
                  {ln.periodNo ? `Bulan ${ln.periodNo}` : "Setahun"}
                </td>
                <td className="px-3 py-2 text-right font-mono">
                  {formatRupiah(ln.budgetAmount)}
                </td>
                <td className="px-3 py-2 text-right font-mono">
                  {formatRupiah(ln.actualAmount)}
                </td>
                <td className="px-3 py-2 text-right font-mono font-semibold text-emerald-800">
                  {formatRupiah(ln.remainingAmount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
