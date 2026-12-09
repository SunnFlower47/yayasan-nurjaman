"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { guardFinanceAction, toFinanceErrorResult } from "../lib/action-guard";
import { transactionService } from "../services/transaction.service";
import type { FinanceMutationResult, FinancialTransactionItem } from "../types";

export async function saveTransactionDraftAction(
  payload: unknown
): Promise<FinanceMutationResult<FinancialTransactionItem>> {
  const reqHeaders = await headers();
  const guard = await guardFinanceAction(reqHeaders, "finance.create");
  if (!guard.ok) return { success: false, error: guard.error };

  try {
    const data = await transactionService.saveDraft(payload, guard.actor);
    revalidatePath("/admin/keuangan/transaksi");
    return { success: true, data };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal menyimpan draf transaksi.");
  }
}

export async function uploadTransactionReceiptAction(
  formData: FormData
): Promise<FinanceMutationResult<{ mediaAssetId: string }>> {
  const reqHeaders = await headers();
  const guard = await guardFinanceAction(reqHeaders, "finance.create");
  if (!guard.ok) return { success: false, error: guard.error };

  const transactionId = String(formData.get("transactionId") ?? "");
  const file = formData.get("file");
  const description = String(formData.get("description") ?? "").trim() || null;
  if (!transactionId || !file || !(file instanceof File) || file.size === 0) {
    return { success: false, error: "ID transaksi dan berkas lampiran wajib valid." };
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const data = await transactionService.attachReceiptFile({
      transactionId,
      fileBuffer: buffer,
      originalName: file.name,
      declaredMime: file.type,
      description,
      actor: guard.actor,
    });
    revalidatePath(`/admin/keuangan/transaksi/${transactionId}`);
    return { success: true, data };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal mengunggah lampiran bukti transaksi.");
  }
}

export async function removeTransactionReceiptAction(
  transactionId: string,
  mediaAssetId: string
): Promise<FinanceMutationResult> {
  const reqHeaders = await headers();
  const guard = await guardFinanceAction(reqHeaders, "finance.create");
  if (!guard.ok) return { success: false, error: guard.error };

  try {
    await transactionService.removeReceiptAttachment(
      transactionId,
      mediaAssetId,
      guard.actor
    );
    revalidatePath(`/admin/keuangan/transaksi/${transactionId}`);
    return { success: true };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal menghapus lampiran transaksi.");
  }
}

export async function submitOrPostTransactionAction(
  transactionId: string,
  version: number
): Promise<
  FinanceMutationResult<{ outcome: string; txnNo?: string; journalEntryNo?: string }>
> {
  const reqHeaders = await headers();
  const guard = await guardFinanceAction(reqHeaders, "journal.post");
  if (!guard.ok) return { success: false, error: guard.error };

  try {
    const data = await transactionService.submitOrPost(
      transactionId,
      version,
      guard.actor
    );
    revalidatePath("/admin/keuangan");
    revalidatePath("/admin/keuangan/transaksi");
    revalidatePath(`/admin/keuangan/transaksi/${transactionId}`);
    revalidatePath("/admin/keuangan/jurnal");
    revalidatePath("/admin/keuangan/buku-besar");
    revalidatePath("/admin/keuangan/neraca-saldo");
    return { success: true, data };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal memproses/memposting transaksi.");
  }
}

export async function voidTransactionAction(
  payload: unknown
): Promise<FinanceMutationResult<{ reversalEntryNo: string }>> {
  const reqHeaders = await headers();
  const guard = await guardFinanceAction(reqHeaders, "journal.void", 5);
  if (!guard.ok) {
    return { success: false, error: guard.error, requiresReauth: guard.requiresReauth };
  }

  try {
    const data = await transactionService.voidTransaction(payload, guard.actor);
    revalidatePath("/admin/keuangan");
    revalidatePath("/admin/keuangan/transaksi");
    revalidatePath("/admin/keuangan/jurnal");
    revalidatePath("/admin/keuangan/neraca-saldo");
    return { success: true, data };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal membatalkan (VOID) transaksi.");
  }
}
