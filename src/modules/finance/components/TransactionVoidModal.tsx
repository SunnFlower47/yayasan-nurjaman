"use client";

import React from "react";
import { Button } from "@/components/shared/Button";

export function TransactionVoidModal({
  open,
  voidReason,
  busy,
  onChangeReason,
  onClose,
  onConfirm,
}: {
  open: boolean;
  voidReason: string;
  busy: boolean;
  onChangeReason: (value: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <h3 className="text-base font-semibold text-stone-900">
          Batalkan Transaksi (VOID)
        </h3>
        <p className="mt-1 text-xs text-stone-600">
          Transaksi dan jurnal terkait tidak akan dihapus, melainkan dibuat jurnal
          pembalik.
        </p>
        <textarea
          required
          minLength={5}
          rows={3}
          value={voidReason}
          onChange={(e) => onChangeReason(e.target.value)}
          placeholder="Tuliskan alasan pembatalan minimal 5 karakter..."
          className="mt-3 w-full rounded border border-stone-300 p-2.5 text-sm"
        />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Tutup
          </Button>
          <Button
            variant="danger"
            disabled={busy || voidReason.trim().length < 5}
            onClick={onConfirm}
          >
            Konfirmasi Void
          </Button>
        </div>
      </div>
    </div>
  );
}
