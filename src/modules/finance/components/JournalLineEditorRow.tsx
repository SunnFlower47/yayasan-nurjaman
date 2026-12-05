"use client";

import React from "react";
import { Trash2 } from "lucide-react";
import { MoneyInput } from "@/components/shared/MoneyInput";
import type { ChartOfAccountItem, NetAssetClassValue } from "../types";

export interface LineDraft {
  accountId: string;
  side: "DEBIT" | "CREDIT";
  amount: string;
  memo: string;
  netAssetClass: NetAssetClassValue;
}

export function needsNetAssetClass(acc: ChartOfAccountItem | undefined): boolean {
  return Boolean(
    acc && (acc.type === "REVENUE" || acc.type === "EXPENSE" || acc.type === "NET_ASSET")
  );
}

export function sumSides(lines: LineDraft[]) {
  let debit = BigInt(0);
  let credit = BigInt(0);
  for (const l of lines) {
    const val = l.amount ? BigInt(l.amount) : BigInt(0);
    if (l.side === "DEBIT") debit += val;
    else credit += val;
  }
  return { debit, credit, balanced: debit > BigInt(0) && debit === credit };
}

export function JournalLineEditorRow({
  idx,
  line,
  postable,
  accMap,
  canDelete,
  onChange,
  onRemove,
}: {
  idx: number;
  line: LineDraft;
  postable: ChartOfAccountItem[];
  accMap: Map<string, ChartOfAccountItem>;
  canDelete: boolean;
  onChange: (patch: Partial<LineDraft>) => void;
  onRemove: () => void;
}) {
  const requiresNac = needsNetAssetClass(accMap.get(line.accountId));
  return (
    <div className="grid grid-cols-1 gap-2 rounded-lg border border-stone-200 bg-stone-50 p-2.5 sm:grid-cols-12">
      <select
        aria-label={`Akun baris ${idx + 1}`}
        value={line.accountId}
        onChange={(e) => onChange({ accountId: e.target.value })}
        className="rounded border border-stone-300 bg-white px-2 py-1.5 text-xs sm:col-span-4"
      >
        {postable.map((a) => (
          <option key={a.id} value={a.id}>
            {a.code} — {a.name}
          </option>
        ))}
      </select>
      <select
        aria-label={`Sisi baris ${idx + 1}`}
        value={line.side}
        onChange={(e) => onChange({ side: e.target.value as "DEBIT" | "CREDIT" })}
        className="rounded border border-stone-300 bg-white px-2 py-1.5 text-xs sm:col-span-2"
      >
        <option value="DEBIT">DEBIT</option>
        <option value="CREDIT">KREDIT</option>
      </select>
      <div className="sm:col-span-3">
        <MoneyInput
          ariaLabel={`Nominal baris ${idx + 1}`}
          value={line.amount}
          onChange={(digits) => onChange({ amount: digits })}
        />
      </div>
      <select
        aria-label={`Kelas aset neto baris ${idx + 1}`}
        disabled={!requiresNac}
        value={line.netAssetClass}
        onChange={(e) =>
          onChange({ netAssetClass: e.target.value as NetAssetClassValue })
        }
        className="rounded border border-stone-300 bg-white px-2 py-1.5 text-xs disabled:bg-stone-100 sm:col-span-2"
      >
        <option value="WITHOUT_RESTRICTION">Tanpa Pembatasan</option>
        <option value="WITH_RESTRICTION">Dengan Pembatasan</option>
      </select>
      <button
        type="button"
        disabled={!canDelete}
        onClick={onRemove}
        className="inline-flex items-center justify-center rounded border border-stone-300 bg-white p-1.5 text-stone-600 disabled:opacity-40"
        aria-label="Hapus baris"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
