"use client";

import React, { useState } from "react";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import { DatePicker } from "@/components/shared/DatePicker";
import { Dialog } from "@/components/shared/Dialog";
import { Input } from "@/components/shared/Input";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { Select } from "@/components/shared/Select";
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

function optStr(v: string): string | null {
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

  function handleCategoryChange(nextId: string) {
    setCategoryId(nextId);
    const cat = categories.find((c) => c.id === nextId);
    if (cat?.defaultNetAssetClass) setNetAssetClass(cat.defaultNetAssetClass);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const nonTfr = type !== "TRANSFER";
    const fundOrNull = nonTfr ? optStr(restrictedFundId) : null;
    const res = await saveTransactionDraftAction({
      type,
      txnDate,
      cashBankAccountId,
      counterAccountId: nonTfr ? null : counterAccountId,
      categoryId: nonTfr ? categoryId : null,
      partyId: optStr(partyId),
      restrictedFundId: fundOrNull,
      netAssetClass: nonTfr ? netAssetClass : null,
      amount: amount || "0",
      description,
      referenceNo: optStr(referenceNo),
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
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title="Catat Draf Transaksi Keuangan"
      maxWidthClass="max-w-2xl"
    >
      {err && <Alert variant="danger">{err}</Alert>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Select
            label="Jenis Transaksi"
            value={type}
            onValueChange={(v) => {
              setType(v as TransactionTypeValue);
              setCategoryId("");
            }}
            options={[
              { value: "INCOME", label: "Pemasukan" },
              { value: "EXPENSE", label: "Pengeluaran" },
              { value: "TRANSFER", label: "Transfer Antar Kas/Bank" },
            ]}
          />
          <DatePicker label="Tanggal" value={txnDate} onChange={setTxnDate} required />
          <MoneyInput label="Nominal (Rp)" value={amount} onChange={setAmount} required />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Select
            label={type === "TRANSFER" ? "Rekening Sumber" : "Rekening Kas / Bank"}
            value={cashBankAccountId}
            onValueChange={setCashBankAccountId}
            options={cashBanks
              .filter((c) => c.isActive)
              .map((cb) => ({ value: cb.id, label: `${cb.accountCode} — ${cb.name}` }))}
          />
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
          <div className="sm:col-span-2">
            <Input
              label="Uraian Transaksi"
              required
              minLength={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Misal: Pembelian perlengkapan sekolah santunan"
            />
          </div>
          <Input
            label="No. Kuitansi / Ref"
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder="Opsional"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" isLoading={busy}>
            Simpan Draf
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
