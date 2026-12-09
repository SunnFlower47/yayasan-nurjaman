"use client";

import React, { useState } from "react";
import { Paperclip, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import {
  removeTransactionReceiptAction,
  uploadTransactionReceiptAction,
} from "../actions/transaction.action";
import type { TransactionAttachmentItem } from "../types";

export function TransactionAttachmentsPanel({
  transactionId,
  attachments,
  locked,
  canCreate,
  onChanged,
}: {
  transactionId: string;
  attachments: TransactionAttachmentItem[];
  locked: boolean;
  canCreate: boolean;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [desc, setDesc] = useState("");

  async function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("transactionId", transactionId);
    fd.set("description", desc);
    setBusy(true);
    setMsg(null);
    const res = await uploadTransactionReceiptAction(fd);
    setBusy(false);
    setMsg({
      ok: res.success,
      text: res.success
        ? "Bukti transaksi privat berhasil diunggah."
        : (res.error ?? "Gagal mengunggah bukti."),
    });
    if (res.success) {
      setDesc("");
      onChanged();
    }
  }

  async function handleDelete(mediaAssetId: string) {
    setBusy(true);
    setMsg(null);
    const res = await removeTransactionReceiptAction(transactionId, mediaAssetId);
    setBusy(false);
    setMsg({
      ok: res.success,
      text: res.success
        ? "Lampiran dihapus."
        : (res.error ?? "Gagal menghapus lampiran."),
    });
    if (res.success) onChanged();
  }

  return (
    <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
          <Paperclip className="h-4 w-4 text-emerald-700" /> Lampiran Bukti Transaksi
          (Privat)
        </h3>
        {locked && (
          <span className="rounded bg-stone-100 px-2 py-0.5 text-xs text-stone-600">
            Terkunci permanen (POSTED/VOID)
          </span>
        )}
      </div>

      {msg && <Alert variant={msg.ok ? "success" : "danger"}>{msg.text}</Alert>}

      {attachments.length === 0 ? (
        <p className="text-xs text-stone-500">Belum ada lampiran bukti.</p>
      ) : (
        <ul className="divide-y divide-stone-100 text-sm">
          {attachments.map((att) => (
            <li key={att.id} className="flex items-center justify-between py-2">
              <div>
                <a
                  href={`/admin/keuangan/lampiran/${att.mediaAssetId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-emerald-700 hover:underline"
                >
                  {att.originalName}
                </a>
                <p className="text-xs text-stone-500">
                  {att.description ?? "Bukti transaksi"} • {att.sizeBytes} B
                </p>
              </div>
              {!locked && canCreate && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDelete(att.mediaAssetId)}
                  className="rounded border border-stone-200 p-1.5 text-stone-600 hover:bg-rose-50 hover:text-rose-700"
                  aria-label="Hapus lampiran"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {!locked && canCreate && (
        <form onSubmit={handleUpload} className="flex flex-wrap items-end gap-2 pt-2">
          <label className="text-xs font-medium text-stone-700">
            Berkas (PNG/JPG/WebP, maks 5 MB)
            <input
              name="file"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              required
              className="mt-1 block text-xs"
            />
          </label>
          <label className="flex-1 text-xs font-medium text-stone-700">
            Keterangan Bukti
            <input
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Misal: Foto struk transfer"
              className="mt-1 w-full rounded border border-stone-300 px-2.5 py-1.5 text-xs"
            />
          </label>
          <Button type="submit" size="sm" disabled={busy}>
            <Upload className="mr-1 h-3.5 w-3.5" /> Unggah Bukti
          </Button>
        </form>
      )}
    </div>
  );
}
