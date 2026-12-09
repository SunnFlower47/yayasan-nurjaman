"use client";

import React, { useState } from "react";
import { Paperclip, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import { Input } from "@/components/shared/Input";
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
    <div className="space-y-3 rounded-lg border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Paperclip className="h-4 w-4 text-primary" aria-hidden="true" />
          Lampiran Bukti Transaksi (Privat)
        </h3>
        {locked && (
          <span className="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            Terkunci permanen (POSTED/VOID)
          </span>
        )}
      </div>

      {msg && <Alert variant={msg.ok ? "success" : "danger"}>{msg.text}</Alert>}

      {attachments.length === 0 ? (
        <p className="text-xs text-muted-foreground">Belum ada lampiran bukti.</p>
      ) : (
        <ul className="divide-y divide-border text-sm">
          {attachments.map((att) => (
            <li key={att.id} className="flex items-center justify-between py-2">
              <div>
                <a
                  href={`/admin/keuangan/lampiran/${att.mediaAssetId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-primary hover:underline"
                >
                  {att.originalName}
                </a>
                <p className="text-xs text-muted-foreground">
                  {att.description ?? "Bukti transaksi"} • {att.sizeBytes} B
                </p>
              </div>
              {!locked && canCreate && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={() => handleDelete(att.mediaAssetId)}
                  aria-label="Hapus lampiran"
                >
                  <Trash2 className="h-3.5 w-3.5 text-danger" aria-hidden="true" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {!locked && canCreate && (
        <form onSubmit={handleUpload} className="flex flex-wrap items-end gap-3 pt-2">
          <label className="text-xs font-medium text-neutral-800">
            Berkas (PNG/JPG/WebP, maks 5 MB)
            <input
              name="file"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              required
              className="mt-1.5 block text-xs"
            />
          </label>
          <div className="min-w-[200px] flex-1">
            <Input
              label="Keterangan Bukti"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Misal: Foto struk transfer"
            />
          </div>
          <Button type="submit" size="sm" isLoading={busy}>
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Unggah Bukti
          </Button>
        </form>
      )}
    </div>
  );
}
