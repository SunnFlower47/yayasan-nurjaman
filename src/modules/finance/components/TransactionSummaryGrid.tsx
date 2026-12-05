"use client";

import React from "react";
import Link from "next/link";
import { Ban, CheckCircle2, Send, XCircle } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { formatRupiah } from "@/lib/money";
import type { FinancialTransactionItem } from "../types";

export function TransactionHeaderActions({
  status,
  hasPendingReq,
  canPost,
  canApprove,
  canVoid,
  busy,
  onSubmitOrPost,
  onDecide,
  onOpenVoid,
}: {
  status: string;
  hasPendingReq: boolean;
  canPost: boolean;
  canApprove: boolean;
  canVoid: boolean;
  busy: boolean;
  onSubmitOrPost: () => void;
  onDecide: (d: "APPROVE" | "REJECT") => void;
  onOpenVoid: () => void;
}) {
  const canDoPost = canPost && (status === "DRAFT" || status === "APPROVED");
  return (
    <div className="flex flex-wrap gap-2">
      {canDoPost && (
        <Button disabled={busy} onClick={onSubmitOrPost}>
          <Send className="mr-1.5 h-4 w-4" />
          {status === "APPROVED" ? "Post ke Buku Besar" : "Ajukan / Post"}
        </Button>
      )}
      {canApprove && hasPendingReq && (
        <>
          <Button disabled={busy} onClick={() => onDecide("APPROVE")}>
            <CheckCircle2 className="mr-1.5 h-4 w-4" /> Setujui
          </Button>
          <Button variant="danger" disabled={busy} onClick={() => onDecide("REJECT")}>
            <XCircle className="mr-1.5 h-4 w-4" /> Tolak
          </Button>
        </>
      )}
      {canVoid && status === "POSTED" && (
        <Button variant="danger" onClick={onOpenVoid}>
          <Ban className="mr-1.5 h-4 w-4" /> Batalkan (VOID)
        </Button>
      )}
    </div>
  );
}

export function TransactionSummaryGrid({
  transaction,
}: {
  transaction: FinancialTransactionItem;
}) {
  const counterpart = transaction.categoryName ?? transaction.counterAccountName ?? "-";
  return (
    <div className="grid grid-cols-1 gap-4 rounded-xl border border-stone-200 bg-white p-5 sm:grid-cols-3">
      <div>
        <p className="text-xs text-stone-500">Nominal & Status</p>
        <p className="mt-1 font-mono text-xl font-bold text-stone-900">
          {formatRupiah(transaction.amount)}
        </p>
        <span className="mt-1 inline-block rounded bg-stone-100 px-2 py-0.5 text-xs font-semibold">
          {transaction.status}
        </span>
      </div>
      <div className="text-sm">
        <p className="text-xs text-stone-500">Rekening & Lawan</p>
        <p className="mt-1 font-medium text-stone-900">
          {transaction.cashBankAccountName}
        </p>
        <p className="text-xs text-stone-600">{counterpart}</p>
        <p className="text-xs text-stone-500">
          Pihak: {transaction.partyName ?? "-"} • Aset Neto:{" "}
          {transaction.netAssetClass ?? "-"}
        </p>
      </div>
      <div className="text-sm">
        <p className="text-xs text-stone-500">Keterlacakan Jurnal</p>
        {transaction.journalEntryId ? (
          <Link
            href={`/admin/keuangan/jurnal/${transaction.journalEntryId}`}
            className="mt-1 inline-block font-mono font-semibold text-emerald-700 hover:underline"
          >
            {transaction.journalEntryNo ?? transaction.journalEntryId}
          </Link>
        ) : (
          <p className="mt-1 text-xs text-stone-500">Belum diposting ke jurnal.</p>
        )}
        {transaction.voidReason && (
          <p className="mt-1 text-xs text-rose-700">
            Alasan Void: {transaction.voidReason}
          </p>
        )}
      </div>
    </div>
  );
}
