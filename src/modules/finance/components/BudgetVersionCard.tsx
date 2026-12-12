"use client";

import React, { useState } from "react";
import { Lock } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Input } from "@/components/shared/Input";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { Select } from "@/components/shared/Select";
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
    <div className="space-y-4 rounded-lg border border-border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div>
          <h3 className="text-base font-semibold text-foreground">
            {version.name} — Tahun {version.fiscalYearCode} (Revisi v{version.versionNo})
          </h3>
          <p className="text-xs text-muted-foreground">
            Status: <span className="font-semibold">{version.status}</span> • Total Pagu:{" "}
            <span className="font-mono font-semibold tabular-nums text-foreground">
              {formatRupiah(version.totalBudget)}
            </span>
          </p>
        </div>
        {editable && (
          <Button size="sm" isLoading={busy} onClick={handleApprove}>
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Kunci &amp; Setujui Pagu
          </Button>
        )}
      </div>

      {editable && (
        <form
          onSubmit={handleAddLine}
          className="grid grid-cols-1 items-end gap-3 sm:grid-cols-5"
        >
          <div className="sm:col-span-2">
            <Select
              label="Akun COA"
              value={accountId}
              onValueChange={setAccountId}
              options={[
                { value: "", label: "-- Pilih Akun Pendapatan/Beban --" },
                ...postable.map((a) => ({ value: a.id, label: `${a.code} — ${a.name}` })),
              ]}
            />
          </div>
          <Input
            label="Bulan (Opsional)"
            type="number"
            min={1}
            max={12}
            value={periodNo}
            onChange={(e) => setPeriodNo(e.target.value)}
            placeholder="Setahun"
          />
          <MoneyInput label="Nominal Pagu" value={amount} onChange={setAmount} required />
          <div className="flex justify-end">
            <Button type="submit" size="sm" isLoading={busy}>
              Simpan Pagu
            </Button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-muted/60 border-b border-border text-muted-foreground">
            <tr>
              <th className="px-3 py-2">Akun COA</th>
              <th className="px-3 py-2">Periode</th>
              <th className="px-3 py-2 text-right">Pagu</th>
              <th className="px-3 py-2 text-right">Realisasi</th>
              <th className="px-3 py-2 text-right">Sisa Pagu</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {version.lines.map((ln) => (
              <tr key={ln.id}>
                <td className="px-3 py-2 font-mono">
                  {ln.accountCode} — {ln.accountName}
                </td>
                <td className="px-3 py-2">
                  {ln.periodNo ? `Bulan ${ln.periodNo}` : "Setahun"}
                </td>
                <td className="px-3 py-2 text-right font-mono tabular-nums">
                  {formatRupiah(ln.budgetAmount)}
                </td>
                <td className="px-3 py-2 text-right font-mono tabular-nums">
                  {formatRupiah(ln.actualAmount)}
                </td>
                <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums text-primary">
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
