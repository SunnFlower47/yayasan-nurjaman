"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import { formatRupiah } from "@/lib/money";
import { createManualJournalAction } from "../actions/journal.action";
import {
  JournalLineEditorRow,
  LineDraft,
  needsNetAssetClass,
  sumSides,
} from "./JournalLineEditorRow";
import type { ChartOfAccountItem } from "../types";

export function CreateManualJournalDialog({
  open,
  accounts,
  onClose,
  onCreated,
}: {
  open: boolean;
  accounts: ChartOfAccountItem[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const postable = accounts.filter((a) => a.isPostable && a.isActive);
  const firstId = postable[0]?.id ?? "";
  const secondId = postable[1]?.id ?? firstId;

  const [entryDate, setEntryDate] = useState("2026-01-15");
  const [description, setDescription] = useState("");
  const [lines, setLines] = useState<LineDraft[]>([
    {
      accountId: firstId,
      side: "DEBIT",
      amount: "",
      memo: "",
      netAssetClass: "WITHOUT_RESTRICTION",
    },
    {
      accountId: secondId,
      side: "CREDIT",
      amount: "",
      memo: "",
      netAssetClass: "WITHOUT_RESTRICTION",
    },
  ]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;
  const accMap = new Map(postable.map((a) => [a.id, a]));
  const totals = sumSides(lines);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await createManualJournalAction({
      entryDate,
      description,
      lines: lines.map((l) => ({
        accountId: l.accountId,
        debit: l.side === "DEBIT" ? l.amount || "0" : "0",
        credit: l.side === "CREDIT" ? l.amount || "0" : "0",
        memo: l.memo || null,
        netAssetClass: needsNetAssetClass(accMap.get(l.accountId))
          ? l.netAssetClass
          : null,
      })),
    });
    setBusy(false);
    if (!res.success) {
      setError(res.error ?? "Gagal menyimpan draf jurnal.");
      return;
    }
    setDescription("");
    onCreated();
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-stone-200 bg-white p-6 shadow-xl">
        <h2 className="mb-3 text-base font-semibold text-stone-900">
          Buat Draf Jurnal Umum Manual
        </h2>
        {error && (
          <Alert variant="danger" className="mb-3">
            {error}
          </Alert>
        )}
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-700">
                Tanggal Jurnal
              </label>
              <input
                type="date"
                required
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-stone-700">
                Keterangan Jurnal
              </label>
              <input
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Keterangan pembukuan..."
                className="w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            {lines.map((line, idx) => (
              <JournalLineEditorRow
                key={idx}
                idx={idx}
                line={line}
                postable={postable}
                accMap={accMap}
                canDelete={lines.length > 2}
                onChange={(patch) =>
                  setLines((prev) =>
                    prev.map((x, i) => (i === idx ? { ...x, ...patch } : x))
                  )
                }
                onRemove={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
              />
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setLines((prev) => [
                  ...prev,
                  {
                    accountId: firstId,
                    side: "DEBIT",
                    amount: "",
                    memo: "",
                    netAssetClass: "WITHOUT_RESTRICTION",
                  },
                ])
              }
            >
              <Plus className="h-3.5 w-3.5" /> Tambah Baris
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-stone-50 px-3 py-2 text-xs">
            <span>
              Total Debit: <strong>{formatRupiah(totals.debit)}</strong> · Total Kredit:{" "}
              <strong>{formatRupiah(totals.credit)}</strong>
            </span>
            <span
              className={
                totals.balanced
                  ? "font-semibold text-emerald-700"
                  : "font-semibold text-amber-700"
              }
            >
              {totals.balanced ? "Seimbang" : "Belum Seimbang"}
            </span>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" isLoading={busy}>
              Simpan Draf Jurnal
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
