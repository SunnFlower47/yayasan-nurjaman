"use client";

import React from "react";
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
      <label className="text-xs font-medium text-stone-700">
        Rekening Tujuan Transfer
        <select
          required
          value={counterAccountId}
          onChange={(e) => onCounterChange(e.target.value)}
          className="mt-1 w-full rounded border border-stone-300 px-2.5 py-2 text-sm"
        >
          <option value="">-- Pilih Rekening Tujuan --</option>
          {cashBanks
            .filter((c) => c.isActive && c.id !== cashBankAccountId)
            .map((cb) => (
              <option key={cb.id} value={cb.id}>
                {cb.accountCode} — {cb.name}
              </option>
            ))}
        </select>
      </label>
    );
  }
  return (
    <label className="text-xs font-medium text-stone-700">
      Kategori Transaksi
      <select
        required
        value={categoryId}
        onChange={(e) => onCategoryChange(e.target.value)}
        className="mt-1 w-full rounded border border-stone-300 px-2.5 py-2 text-sm"
      >
        <option value="">-- Pilih Kategori --</option>
        {categories
          .filter((c) => c.isActive && c.type === type)
          .map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name} ({cat.accountCode})
            </option>
          ))}
      </select>
    </label>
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
        <label className="text-xs font-medium text-stone-700">
          Klasifikasi Aset Neto (ISAK 35)
          <select
            value={netAssetClass}
            onChange={(e) => onNetAssetChange(e.target.value as NetAssetClassValue)}
            className="mt-1 w-full rounded border border-stone-300 px-2.5 py-2 text-sm"
          >
            <option value="WITHOUT_RESTRICTION">Tanpa Pembatasan</option>
            <option value="WITH_RESTRICTION">Dengan Pembatasan</option>
          </select>
        </label>
      )}
      <label className="text-xs font-medium text-stone-700">
        Pihak Terkait (Opsional)
        <select
          value={partyId}
          onChange={(e) => onPartyChange(e.target.value)}
          className="mt-1 w-full rounded border border-stone-300 px-2.5 py-2 text-sm"
        >
          <option value="">-- Tanpa Pihak --</option>
          {parties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      {!isTransfer && restrictedFunds.length > 0 && (
        <label className="text-xs font-medium text-stone-700 sm:col-span-2">
          Dana Terikat (Opsional — untuk klasifikasi Terikat ISAK 35)
          <select
            value={restrictedFundId}
            onChange={(e) => onFundChange(e.target.value)}
            className="mt-1 w-full rounded border border-stone-300 px-2.5 py-2 text-sm"
          >
            <option value="">-- Tanpa Dana Terikat --</option>
            {restrictedFunds.map((rf) => (
              <option key={rf.id} value={rf.id}>
                {rf.code} — {rf.name}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
