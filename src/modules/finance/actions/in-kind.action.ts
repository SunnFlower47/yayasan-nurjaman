"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { guardFinanceAction, toFinanceErrorResult } from "../lib/action-guard";
import { inKindService } from "../services/in-kind.service";
import type { FinanceMutationResult } from "../types";

export async function createInKindDonationAction(
  payload: unknown
): Promise<FinanceMutationResult<{ id: string; journalEntryNo: string | null }>> {
  const reqHeaders = await headers();
  const guard = await guardFinanceAction(reqHeaders, "finance.manage_in_kind");
  if (!guard.ok) return { success: false, error: guard.error };

  try {
    const data = await inKindService.createDonation(payload, guard.actor);
    revalidatePath("/admin/keuangan/donasi-non-kas");
    revalidatePath("/admin/keuangan/jurnal");
    revalidatePath("/admin/keuangan/neraca-saldo");
    return { success: true, data };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal mencatat donasi non-kas.");
  }
}
