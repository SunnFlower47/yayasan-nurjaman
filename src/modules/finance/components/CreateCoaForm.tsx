"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import { upsertCoaAccountAction } from "../actions/coa.action";
import type {
  AccountTypeValue,
  CashFlowCategoryValue,
  ChartOfAccountItem,
  ExpenseFunctionValue,
  NormalBalanceValue,
} from "../types";

export function CreateCoaForm({
  parents,
  onCreated,
}: {
  parents: ChartOfAccountItem[];
  onCreated: () => void;
}) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [type, setType] = useState<AccountTypeValue>("EXPENSE");
  const [normalBalance, setNormalBalance] = useState<NormalBalanceValue>("DEBIT");
  const [parentId, setParentId] = useState("");
  const [isPostable, setIsPostable] = useState(true);
  const [isCashBank, setIsCashBank] = useState(false);
  const [cashFlowCategory, setCashFlowCategory] = useState<CashFlowCategoryValue | "">(
    "OPERATING"
  );
  const [expenseFunction, setExpenseFunction] = useState<ExpenseFunctionValue | "">(
    "PROGRAM"
  );
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const res = await upsertCoaAccountAction({
      code,
      name,
      type,
      normalBalance,
      parentId: parentId || null,
      isPostable,
      isCashBank,
      cashFlowCategory: cashFlowCategory || null,
      expenseFunction: type === "EXPENSE" ? expenseFunction || null : null,
      isActive: true,
    });
    setBusy(false);
    setFeedback({
      ok: res.success,
      msg: res.success
        ? "Akun COA berhasil disimpan."
        : (res.error ?? "Gagal menyimpan."),
    });
    if (res.success) {
      setCode("");
      setName("");
      onCreated();
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="space-y-3 rounded-xl border border-stone-200 bg-white p-5"
    >
      <h2 className="text-sm font-semibold text-stone-900">Tambah Akun COA Baru</h2>
      {feedback && (
        <Alert variant={feedback.ok ? "success" : "danger"}>{feedback.msg}</Alert>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <input
          required
          placeholder="Kode (misal: 5-3200)"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="rounded-md border border-stone-300 px-3 py-1.5 font-mono text-sm"
        />
        <input
          required
          placeholder="Nama Akun"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded-md border border-stone-300 px-3 py-1.5 text-sm sm:col-span-2"
        />
        <select
          aria-label="Induk Akun"
          value={parentId}
          onChange={(e) => setParentId(e.target.value)}
          className="rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm"
        >
          <option value="">-- Tanpa Induk --</option>
          {parents.map((p) => (
            <option key={p.id} value={p.id}>
              {p.code} — {p.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Tipe Akun"
          value={type}
          onChange={(e) => setType(e.target.value as AccountTypeValue)}
          className="rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm"
        >
          <option value="ASSET">ASSET</option>
          <option value="LIABILITY">LIABILITY</option>
          <option value="NET_ASSET">NET_ASSET</option>
          <option value="REVENUE">REVENUE</option>
          <option value="EXPENSE">EXPENSE</option>
        </select>
        <select
          aria-label="Saldo Normal"
          value={normalBalance}
          onChange={(e) => setNormalBalance(e.target.value as NormalBalanceValue)}
          className="rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm"
        >
          <option value="DEBIT">DEBIT</option>
          <option value="CREDIT">CREDIT</option>
        </select>
        <select
          aria-label="Kategori Arus Kas"
          value={cashFlowCategory}
          onChange={(e) =>
            setCashFlowCategory(e.target.value as CashFlowCategoryValue | "")
          }
          className="rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm"
        >
          <option value="">Arus Kas: -</option>
          <option value="OPERATING">OPERATING</option>
          <option value="INVESTING">INVESTING</option>
          <option value="FINANCING">FINANCING</option>
        </select>
        <select
          aria-label="Fungsi Beban"
          value={expenseFunction}
          onChange={(e) =>
            setExpenseFunction(e.target.value as ExpenseFunctionValue | "")
          }
          className="rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm"
        >
          <option value="PROGRAM">PROGRAM</option>
          <option value="GENERAL_ADMIN">GENERAL_ADMIN</option>
          <option value="FUNDRAISING">FUNDRAISING</option>
        </select>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-4 text-xs text-stone-700">
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={isPostable}
              onChange={(e) => setIsPostable(e.target.checked)}
            />
            Akun Dapat Diposting (<code>is_postable</code>)
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={isCashBank}
              onChange={(e) => setIsCashBank(e.target.checked)}
            />
            Penanda Kas/Bank (<code>is_cash_bank</code>)
          </label>
        </div>
        <Button type="submit" size="sm" isLoading={busy}>
          <Plus className="h-3.5 w-3.5" /> Simpan Akun COA
        </Button>
      </div>
    </form>
  );
}
