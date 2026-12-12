"use client";

import React from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { MoneyInput } from "@/components/shared/MoneyInput";
import { Select } from "@/components/shared/Select";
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
    <div className="bg-muted/40 grid grid-cols-1 items-center gap-2 rounded-md border border-border p-2.5 sm:grid-cols-12">
      <div className="sm:col-span-4">
        <Select
          ariaLabel={`Akun baris ${idx + 1}`}
          value={line.accountId}
          onValueChange={(v) => onChange({ accountId: v })}
          options={postable.map((a) => ({ value: a.id, label: `${a.code} — ${a.name}` }))}
        />
      </div>
      <div className="sm:col-span-2">
        <Select
          ariaLabel={`Sisi baris ${idx + 1}`}
          value={line.side}
          onValueChange={(v) => onChange({ side: v as "DEBIT" | "CREDIT" })}
          options={[
            { value: "DEBIT", label: "DEBIT" },
            { value: "CREDIT", label: "KREDIT" },
          ]}
        />
      </div>
      <div className="sm:col-span-3">
        <MoneyInput
          ariaLabel={`Nominal baris ${idx + 1}`}
          value={line.amount}
          onChange={(digits) => onChange({ amount: digits })}
        />
      </div>
      <div className="sm:col-span-2">
        <Select
          ariaLabel={`Kelas aset neto baris ${idx + 1}`}
          disabled={!requiresNac}
          value={line.netAssetClass}
          onValueChange={(v) => onChange({ netAssetClass: v as NetAssetClassValue })}
          options={[
            { value: "WITHOUT_RESTRICTION", label: "Tanpa Pembatasan" },
            { value: "WITH_RESTRICTION", label: "Dengan Pembatasan" },
          ]}
        />
      </div>
      <div className="flex justify-end sm:col-span-1">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!canDelete}
          onClick={onRemove}
          aria-label="Hapus baris"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
