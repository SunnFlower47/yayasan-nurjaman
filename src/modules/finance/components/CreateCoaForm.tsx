"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import { Checkbox } from "@/components/shared/Checkbox";
import { Input } from "@/components/shared/Input";
import { Select } from "@/components/shared/Select";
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
      className="space-y-4 rounded-lg border border-border bg-card p-5"
    >
      <h2 className="text-sm font-semibold text-foreground">Tambah Akun COA Baru</h2>
      {feedback && (
        <Alert variant={feedback.ok ? "success" : "danger"}>{feedback.msg}</Alert>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <Input
          aria-label="Kode Akun"
          required
          placeholder="Kode (misal: 5-3200)"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="font-mono"
        />
        <div className="sm:col-span-2">
          <Input
            aria-label="Nama Akun"
            required
            placeholder="Nama Akun"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <Select
          ariaLabel="Induk Akun"
          value={parentId}
          onValueChange={setParentId}
          options={[
            { value: "", label: "-- Tanpa Induk --" },
            ...parents.map((p) => ({ value: p.id, label: `${p.code} — ${p.name}` })),
          ]}
        />
        <Select
          ariaLabel="Tipe Akun"
          value={type}
          onValueChange={(v) => setType(v as AccountTypeValue)}
          options={[
            { value: "ASSET", label: "ASSET" },
            { value: "LIABILITY", label: "LIABILITY" },
            { value: "NET_ASSET", label: "NET_ASSET" },
            { value: "REVENUE", label: "REVENUE" },
            { value: "EXPENSE", label: "EXPENSE" },
          ]}
        />
        <Select
          ariaLabel="Saldo Normal"
          value={normalBalance}
          onValueChange={(v) => setNormalBalance(v as NormalBalanceValue)}
          options={[
            { value: "DEBIT", label: "DEBIT" },
            { value: "CREDIT", label: "CREDIT" },
          ]}
        />
        <Select
          ariaLabel="Kategori Arus Kas"
          value={cashFlowCategory}
          onValueChange={(v) => setCashFlowCategory(v as CashFlowCategoryValue | "")}
          options={[
            { value: "", label: "Arus Kas: -" },
            { value: "OPERATING", label: "OPERATING" },
            { value: "INVESTING", label: "INVESTING" },
            { value: "FINANCING", label: "FINANCING" },
          ]}
        />
        <Select
          ariaLabel="Fungsi Beban"
          value={expenseFunction}
          onValueChange={(v) => setExpenseFunction(v as ExpenseFunctionValue | "")}
          options={[
            { value: "PROGRAM", label: "PROGRAM" },
            { value: "GENERAL_ADMIN", label: "GENERAL_ADMIN" },
            { value: "FUNDRAISING", label: "FUNDRAISING" },
          ]}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-4">
          <Checkbox
            checked={isPostable}
            onCheckedChange={setIsPostable}
            label="Akun Dapat Diposting (is_postable)"
          />
          <Checkbox
            checked={isCashBank}
            onCheckedChange={setIsCashBank}
            label="Penanda Kas/Bank (is_cash_bank)"
          />
        </div>
        <Button type="submit" size="sm" isLoading={busy}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Simpan Akun COA
        </Button>
      </div>
    </form>
  );
}
