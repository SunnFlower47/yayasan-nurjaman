"use client";

import React, { useState } from "react";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { saveTransactionDraftAction } from "../actions/transaction.action";
import {
  CounterOrCategorySelect,
  PartyAndFundSelectors,
} from "./CounterOrCategorySelect";
import type {
  CashBankAccountItem,
  NetAssetClassValue,
  PartyItem,
  RestrictedFundItem,
  TransactionCategoryItem,
  TransactionTypeValue,
} from "../types";

function optField(v: string): string | null {
  return v.trim() || null;
}

export function TransactionCreateDialog({
  open,
  cashBanks,
  categories,
  parties,
  restrictedFunds = [],
  onClose,
  onCreated,
}: {
  open: boolean;
  cashBanks: CashBankAccountItem[];
  categories: TransactionCategoryItem[];
  parties: PartyItem[];
  restrictedFunds?: RestrictedFundItem[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const [type, setType] = useState<TransactionTypeValue>("INCOME");
  const [txnDate, setTxnDate] = useState("2026-01-15");
  const [cashBankAccountId, setCashBankAccountId] = useState(cashBanks[0]?.id ?? "");
  const [counterAccountId, setCounterAccountId] = useState(cashBanks[1]?.id ?? "");
  const [categoryId, setCategoryId] = useState("");
  const [partyId, setPartyId] = useState("");
  const [restrictedFundId, setRestrictedFundId] = useState("");
  const [netAssetClass, setNetAssetClass] =
    useState<NetAssetClassValue>("WITHOUT_RESTRICTION");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [referenceNo, setReferenceNo] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (!open) return null;

  function handleCategoryChange(nextId: string) {
    setCategoryId(nextId);
    const cat = categories.find((c) => c.id === nextId);
    if (cat?.defaultNetAssetClass) setNetAssetClass(cat.defaultNetAssetClass);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const isTfr = type === "TRANSFER";
    const res = await saveTransactionDraftAction({
      type,
      txnDate,
      cashBankAccountId,
      counterAccountId: isTfr ? counterAccountId : null,
      categoryId: isTfr ? null : categoryId,
      partyId: optField(partyId),
      restrictedFundId: isTfr ? null : optField(restrictedFundId),
      netAssetClass: isTfr ? null : netAssetClass,
      amount: amount || "0",
      description,
      referenceNo: optField(referenceNo),
    });
    setBusy(false);
    if (!res.success) {
      setErr(res.error ?? "Gagal menyimpan draf transaksi.");
      return;
    }
    setAmount("");
    setDescription("");
    setReferenceNo("");
    onCreated();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
        <h3 className="text-lg font-semibold text-stone-900">
          Catat Draf Transaksi Keuangan
        </h3>
        {err && <Alert variant="danger">{err}</Alert>}
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <label className="text-xs font-medium text-stone-700">
              Jenis Transaksi
              <select
                value={type}
                onChange={(e) => {
                  setType(e.target.value as TransactionTypeValue);
                  setCategoryId("");
                }}
                className="mt-1 w-full rounded border border-stone-300 px-2.5 py-2 text-sm"
              >
                <option value="INCOME">Pemasukan</option>
                <option value="EXPENSE">Pengeluaran</option>
                <option value="TRANSFER">Transfer Antar Kas/Bank</option>
              </select>
            </label>
            <label className="text-xs font-medium text-stone-700">
              Tanggal
              <input
                type="date"
                required
                value={txnDate}
                onChange={(e) => setTxnDate(e.target.value)}
                className="mt-1 w-full rounded border border-stone-300 px-2.5 py-2 text-sm"
              />
            </label>
            <div>
              <MoneyInput
                label="Nominal (Rp)"
                value={amount}
                onChange={setAmount}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium text-stone-700">
              {type === "TRANSFER" ? "Rekening Sumber" : "Rekening Kas / Bank"}
              <select
                required
                value={cashBankAccountId}
                onChange={(e) => setCashBankAccountId(e.target.value)}
                className="mt-1 w-full rounded border border-stone-300 px-2.5 py-2 text-sm"
              >
                {cashBanks
                  .filter((c) => c.isActive)
                  .map((cb) => (
                    <option key={cb.id} value={cb.id}>
                      {cb.accountCode} — {cb.name}
                    </option>
                  ))}
              </select>
            </label>
            <CounterOrCategorySelect
              type={type}
              cashBankAccountId={cashBankAccountId}
              counterAccountId={counterAccountId}
              categoryId={categoryId}
              cashBanks={cashBanks}
              categories={categories}
              onCounterChange={setCounterAccountId}
              onCategoryChange={handleCategoryChange}
            />
          </div>

          <PartyAndFundSelectors
            type={type}
            netAssetClass={netAssetClass}
            partyId={partyId}
            restrictedFundId={restrictedFundId}
            parties={parties}
            restrictedFunds={restrictedFunds}
            onNetAssetChange={setNetAssetClass}
            onPartyChange={setPartyId}
            onFundChange={setRestrictedFundId}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="text-xs font-medium text-stone-700 sm:col-span-2">
              Uraian Transaksi
              <input
                required
                minLength={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Misal: Pembelian perlengkapan sekolah santunan"
                className="mt-1 w-full rounded border border-stone-300 px-2.5 py-2 text-sm"
              />
            </label>
            <label className="text-xs font-medium text-stone-700">
              No. Kuitansi / Ref
              <input
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
                placeholder="Opsional"
                className="mt-1 w-full rounded border border-stone-300 px-2.5 py-2 text-sm"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Menyimpan..." : "Simpan Draf"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
