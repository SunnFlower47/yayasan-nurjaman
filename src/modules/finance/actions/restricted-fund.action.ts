"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { guardFinanceAction, toFinanceErrorResult } from "../lib/action-guard";
import { restrictedFundService } from "../services/restricted-fund.service";
import type { FinanceMutationResult } from "../types";

export async function upsertRestrictedFundAction(
  payload: unknown
): Promise<FinanceMutationResult<{ id: string }>> {
  const reqHeaders = await headers();
  const guard = await guardFinanceAction(reqHeaders, "finance.manage_funds");
  if (!guard.ok) return { success: false, error: guard.error };

  try {
    const data = await restrictedFundService.upsertFund(payload, guard.actor);
    revalidatePath("/admin/keuangan/dana-terikat");
    revalidatePath("/admin/keuangan/transaksi");
    return { success: true, data };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal menyimpan dana terikat.");
  }
}

export async function createRestrictionReleaseAction(
  payload: unknown
): Promise<FinanceMutationResult<{ id: string; journalEntryNo: string }>> {
  const reqHeaders = await headers();
  const guard = await guardFinanceAction(reqHeaders, "finance.release_funds");
  if (!guard.ok) return { success: false, error: guard.error };

  try {
    const data = await restrictedFundService.createRelease(payload, guard.actor);
    revalidatePath("/admin/keuangan/dana-terikat");
    revalidatePath("/admin/keuangan/jurnal");
    revalidatePath("/admin/keuangan/buku-besar");
    revalidatePath("/admin/keuangan/neraca-saldo");
    return { success: true, data };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal mencatat pelepasan pembatasan dana.");
  }
}
