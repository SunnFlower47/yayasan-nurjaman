"use client";

import React from "react";
import type {
  CashBankAccountItem,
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
