"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Ban, CheckCircle2, FileText } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/shared/Button";
import { Alert } from "@/components/shared/Alert";
import {
  ReauthDialog,
  type ReauthenticateHandler,
} from "@/components/shared/ReauthDialog";
import { formatRupiah } from "@/lib/money";
import {
  postJournalEntryAction,
  voidJournalEntryAction,
} from "../actions/journal.action";
import type { JournalEntryDetail } from "../types";

export function JournalDetailView({
  entry,
  canPost,
  canVoid,
  onReauthenticate,
}: {
  entry: JournalEntryDetail;
  canPost: boolean;
  canVoid: boolean;
  onReauthenticate: ReauthenticateHandler;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [voidModalOpen, setVoidModalOpen] = useState(false);
  const [voidReason, setVoidReason] = useState("");
  const [pendingRetry, setPendingRetry] = useState<(() => Promise<void>) | null>(null);

  async function handlePost() {
    setBusy(true);
    setFeedback(null);
    const res = await postJournalEntryAction({
      entryId: entry.id,
      version: entry.version,
    });
    setBusy(false);
    setFeedback({
      ok: res.success,
      msg: res.success
        ? `Jurnal berhasil diposting dengan nomor ${res.data?.entryNo}.`
        : (res.error ?? "Gagal memposting jurnal."),
    });
    if (res.success) router.refresh();
  }

  async function handleVoidSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const res = await voidJournalEntryAction({
      entryId: entry.id,
      version: entry.version,
      reason: voidReason,
    });
    setBusy(false);
    if (res.requiresReauth) {
      setPendingRetry(() => () => handleVoidSubmit(e));
      return;
    }
    if (!res.success) {
      setFeedback({ ok: false, msg: res.error ?? "Gagal melakukan void jurnal." });
      return;
    }
    setVoidModalOpen(false);
    setFeedback({
      ok: true,
      msg: `Jurnal di-void; jurnal pembalik terbit dengan nomor ${res.data?.reversalEntryNo}.`,
    });
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <Link
        href="/admin/keuangan/jurnal"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
      >
        <ArrowLeft className="h-4 w-4" /> Kembali ke Jurnal Umum
      </Link>

      <PageHeader
        title={`Jurnal ${entry.entryNo ?? "(DRAFT)"}`}
        description={`Tanggal: ${entry.entryDate} · Periode ${entry.fiscalYearCode}-${String(entry.periodNo).padStart(2, "0")} · Status: ${entry.status}`}
        icon={<FileText className="h-5 w-5" />}
        actions={
          <div className="flex gap-2">
            {entry.status === "DRAFT" && canPost && (
              <Button isLoading={busy} onClick={() => void handlePost()}>
                <CheckCircle2 className="h-4 w-4" /> Posting ke Buku Besar
              </Button>
            )}
            {entry.status === "POSTED" && canVoid && (
              <Button
                variant="danger"
                isLoading={busy}
                onClick={() => setVoidModalOpen(true)}
              >
                <Ban className="h-4 w-4" /> Void via Jurnal Pembalik
              </Button>
            )}
          </div>
        }
      />

      {feedback && (
        <Alert variant={feedback.ok ? "success" : "danger"}>{feedback.msg}</Alert>
      )}

      <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-5">
        <p className="text-sm text-stone-800">{entry.description}</p>
        <div className="overflow-x-auto rounded-lg border border-stone-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 text-stone-600">
              <tr>
                <th className="px-3 py-2">#</th>
                <th className="px-3 py-2">Akun</th>
                <th className="px-3 py-2">Kelas Aset Neto</th>
                <th className="px-3 py-2 text-right">Debit</th>
                <th className="px-3 py-2 text-right">Kredit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {entry.lines.map((l) => (
                <tr key={l.id}>
                  <td className="px-3 py-2 font-mono">{l.lineNo}</td>
                  <td className="px-3 py-2">
                    <span className="font-mono font-semibold">{l.accountCode}</span> —{" "}
                    {l.accountName}
                  </td>
                  <td className="px-3 py-2 font-mono text-stone-500">
                    {l.netAssetClass ?? "-"}
                  </td>
                  <td className="px-3 py-2 text-right font-mono">
                    {formatRupiah(l.debit)}
                  </td>
                  <td className="px-3 py-2 text-right font-mono">
                    {formatRupiah(l.credit)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-stone-300 bg-stone-50 font-semibold">
              <tr>
                <td colSpan={3} className="px-3 py-2 text-right">
                  Total
                </td>
                <td className="px-3 py-2 text-right font-mono">
                  {formatRupiah(entry.totalDebit)}
                </td>
                <td className="px-3 py-2 text-right font-mono">
                  {formatRupiah(entry.totalCredit)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {voidModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4"
        >
          <form
            onSubmit={(e) => void handleVoidSubmit(e)}
            className="w-full max-w-md space-y-4 rounded-xl border border-stone-200 bg-white p-6 shadow-xl"
          >
            <h2 className="text-base font-semibold text-stone-900">
              Void Jurnal {entry.entryNo}
            </h2>
            <p className="text-xs text-stone-600">
              Pembatalan membuat jurnal pembalik baru dan mengunci entri ini sebagai VOID.
            </p>
            <textarea
              required
              minLength={5}
              rows={3}
              aria-label="Alasan void jurnal"
              value={voidReason}
              onChange={(e) => setVoidReason(e.target.value)}
              placeholder="Tuliskan alasan pembatalan..."
              className="w-full rounded-md border border-stone-300 p-2.5 text-sm"
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setVoidModalOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" variant="danger" isLoading={busy}>
                Konfirmasi Void
              </Button>
            </div>
          </form>
        </div>
      )}

      <ReauthDialog
        open={Boolean(pendingRetry)}
        onClose={() => setPendingRetry(null)}
        onReauthenticate={onReauthenticate}
        onSuccess={async () => {
          const fn = pendingRetry;
          setPendingRetry(null);
          if (fn) await fn();
        }}
      />
    </div>
  );
}
