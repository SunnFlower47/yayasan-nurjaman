"use client";

import React from "react";
import { Select } from "@/components/shared/Select";
import type {
  CashBankAccountItem,
  NetAssetClassValue,
  PartyItem,
  RestrictedFundItem,
  TransactionCategoryItem,
  TransactionTypeValue,
} from "../types";

export function CounterOrCategorySelect({
  type,
  cashBankAccountId,
  counterAccountId,
  categoryId,
  cashBanks,
  categories,
  onCounterChange,
  onCategoryChange,
}: {
  type: TransactionTypeValue;
  cashBankAccountId: string;
  counterAccountId: string;
  categoryId: string;
  cashBanks: CashBankAccountItem[];
  categories: TransactionCategoryItem[];
  onCounterChange: (v: string) => void;
  onCategoryChange: (v: string) => void;
}) {
  if (type === "TRANSFER") {
    return (
      <Select
        label="Rekening Tujuan Transfer"
        value={counterAccountId}
        onValueChange={onCounterChange}
        options={[
          { value: "", label: "-- Pilih Rekening Tujuan --" },
          ...cashBanks
            .filter((c) => c.isActive && c.id !== cashBankAccountId)
            .map((cb) => ({ value: cb.id, label: `${cb.accountCode} — ${cb.name}` })),
        ]}
      />
    );
  }
  return (
    <Select
      label="Kategori Transaksi"
      value={categoryId}
      onValueChange={onCategoryChange}
      options={[
        { value: "", label: "-- Pilih Kategori --" },
        ...categories
          .filter((c) => c.isActive && c.type === type)
          .map((cat) => ({ value: cat.id, label: `${cat.name} (${cat.accountCode})` })),
      ]}
    />
  );
}

export function PartyAndFundSelectors({
  type,
  netAssetClass,
  partyId,
  restrictedFundId,
  parties,
  restrictedFunds,
  onNetAssetChange,
  onPartyChange,
  onFundChange,
}: {
  type: TransactionTypeValue;
  netAssetClass: NetAssetClassValue;
  partyId: string;
  restrictedFundId: string;
  parties: PartyItem[];
  restrictedFunds: RestrictedFundItem[];
  onNetAssetChange: (v: NetAssetClassValue) => void;
  onPartyChange: (v: string) => void;
  onFundChange: (v: string) => void;
}) {
  const isTransfer = type === "TRANSFER";
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {!isTransfer && (
        <Select
          label="Klasifikasi Aset Neto (ISAK 35)"
          value={netAssetClass}
          onValueChange={(v) => onNetAssetChange(v as NetAssetClassValue)}
          options={[
            { value: "WITHOUT_RESTRICTION", label: "Tanpa Pembatasan" },
            { value: "WITH_RESTRICTION", label: "Dengan Pembatasan" },
          ]}
        />
      )}
      <Select
        label="Pihak Terkait (Opsional)"
        value={partyId}
        onValueChange={onPartyChange}
        options={[
          { value: "", label: "-- Tanpa Pihak --" },
          ...parties.map((p) => ({ value: p.id, label: p.name })),
        ]}
      />
      {!isTransfer && restrictedFunds.length > 0 && (
        <div className="sm:col-span-2">
          <Select
            label="Dana Terikat (Opsional — untuk klasifikasi Terikat ISAK 35)"
            value={restrictedFundId}
            onValueChange={onFundChange}
            options={[
              { value: "", label: "-- Tanpa Dana Terikat --" },
              ...restrictedFunds.map((rf) => ({
                value: rf.id,
                label: `${rf.code} — ${rf.name}`,
              })),
            ]}
          />
        </div>
      )}
    </div>
  );
}
