"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Alert } from "@/components/shared/Alert";
import {
  ReauthDialog,
  type ReauthenticateHandler,
} from "@/components/shared/ReauthDialog";
import { decideApprovalAction } from "../actions/approval.action";
import {
  submitOrPostTransactionAction,
  voidTransactionAction,
} from "../actions/transaction.action";
import { TransactionAttachmentsPanel } from "./TransactionAttachmentsPanel";
import {
  TransactionHeaderActions,
  TransactionSummaryGrid,
} from "./TransactionSummaryGrid";
import { TransactionVoidModal } from "./TransactionVoidModal";
import type { FinancialTransactionItem } from "../types";

function formatSubmitMsg(res: {
  success: boolean;
  error?: string | undefined;
  data?: { outcome: string; txnNo?: string; journalEntryNo?: string } | undefined;
}): { ok: boolean; msg: string } {
  if (!res.success) return { ok: false, msg: res.error ?? "Gagal memproses transaksi." };
  if (res.data?.outcome === "PENDING_APPROVAL") {
    return { ok: true, msg: "Transaksi diajukan ke antrean approval." };
  }
  return {
    ok: true,
    msg: `Transaksi diposting (${res.data?.txnNo ?? ""}) -> Jurnal ${res.data?.journalEntryNo ?? ""}.`,
  };
}

export function TransactionDetailView({
  transaction,
  canCreate,
  canPost,
  canApprove,
  canVoid,
  onReauthenticate,
}: {
  transaction: FinancialTransactionItem;
  canCreate: boolean;
  canPost: boolean;
  canApprove: boolean;
  canVoid: boolean;
  onReauthenticate: ReauthenticateHandler;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [voidModalOpen, setVoidModalOpen] = useState(false);
  const [voidReason, setVoidReason] = useState("");
  const [pendingRetry, setPendingRetry] = useState<(() => Promise<void>) | null>(null);

  const locked = transaction.status === "POSTED" || transaction.status === "VOID";
  const pendingReq = transaction.approvalRequests.find((r) => r.status === "PENDING");

  async function handleSubmitOrPost() {
    setBusy(true);
    setFeedback(null);
    const res = await submitOrPostTransactionAction(transaction.id, transaction.version);
    setBusy(false);
    setFeedback(formatSubmitMsg(res));
    if (res.success) router.refresh();
  }

  async function handleDecide(decision: "APPROVE" | "REJECT") {
    if (!pendingReq) return;
    setBusy(true);
    setFeedback(null);
    const res = await decideApprovalAction({
      requestId: pendingReq.id,
      decision,
      comment: decision === "REJECT" ? "Ditolak oleh peninjau" : "Disetujui",
    });
    setBusy(false);
    setFeedback({
      ok: res.success,
      msg: res.success
        ? `Keputusan approval (${decision}) berhasil dicatat.`
        : (res.error ?? "Gagal mencatat keputusan approval."),
    });
    if (res.success) router.refresh();
  }

  async function runVoid() {
    setBusy(true);
    setFeedback(null);
    const res = await voidTransactionAction({
      transactionId: transaction.id,
      version: transaction.version,
      reason: voidReason,
    });
    setBusy(false);
    if (res.requiresReauth) {
      setPendingRetry(() => runVoid);
      return;
    }
    setFeedback({
      ok: res.success,
      msg: res.success
        ? `Transaksi dibatalkan (VOID) dengan jurnal pembalik ${res.data?.reversalEntryNo}.`
        : (res.error ?? "Gagal membatalkan transaksi."),
    });
    if (res.success) {
      setVoidModalOpen(false);
      router.refresh();
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-xs text-stone-500">
        <Link
          href="/admin/keuangan/transaksi"
          className="inline-flex items-center gap-1 hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Daftar Transaksi
        </Link>
      </div>

      <PageHeader
        title={`${transaction.txnNo ?? "Draf Transaksi"} — ${transaction.type}`}
        description={`${transaction.txnDate} • ${transaction.description}`}
        actions={
          <TransactionHeaderActions
            status={transaction.status}
            hasPendingReq={Boolean(pendingReq)}
            canPost={canPost}
            canApprove={canApprove}
            canVoid={canVoid}
            busy={busy}
            onSubmitOrPost={handleSubmitOrPost}
            onDecide={handleDecide}
            onOpenVoid={() => setVoidModalOpen(true)}
          />
        }
      />

      {feedback && (
        <Alert variant={feedback.ok ? "success" : "danger"}>{feedback.msg}</Alert>
      )}
      <TransactionSummaryGrid transaction={transaction} />
      <TransactionAttachmentsPanel
        transactionId={transaction.id}
        attachments={transaction.attachments}
        locked={locked}
        canCreate={canCreate}
        onChanged={() => router.refresh()}
      />
      <TransactionVoidModal
        open={voidModalOpen}
        voidReason={voidReason}
        busy={busy}
        onChangeReason={setVoidReason}
        onClose={() => setVoidModalOpen(false)}
        onConfirm={runVoid}
      />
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
