"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import { DatePicker } from "@/components/shared/DatePicker";
import { Dialog } from "@/components/shared/Dialog";
import { Input } from "@/components/shared/Input";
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
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title="Buat Draf Jurnal Umum Manual"
      maxWidthClass="max-w-3xl"
    >
      {error && <Alert variant="danger">{error}</Alert>}
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <DatePicker
            label="Tanggal Jurnal"
            value={entryDate}
            onChange={setEntryDate}
            required
          />
          <div className="sm:col-span-2">
            <Input
              label="Keterangan Jurnal"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Keterangan pembukuan..."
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
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Tambah Baris
          </Button>
        </div>

        <div className="bg-muted/60 flex flex-wrap items-center justify-between gap-2 rounded-md px-3 py-2 text-xs">
          <span className="tabular-nums">
            Total Debit: <strong>{formatRupiah(totals.debit)}</strong> · Total Kredit:{" "}
            <strong>{formatRupiah(totals.credit)}</strong>
          </span>
          <span
            className={
              totals.balanced
                ? "font-semibold text-primary"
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
            Simpan Draf
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
