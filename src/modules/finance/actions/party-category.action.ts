"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { guardFinanceAction, toFinanceErrorResult } from "../lib/action-guard";
import { partyCategoryService } from "../services/party-category.service";
import type { FinanceMutationResult, PartyItem, TransactionCategoryItem } from "../types";

export async function upsertPartyAction(
  payload: unknown
): Promise<FinanceMutationResult<PartyItem>> {
  const reqHeaders = await headers();
  const guard = await guardFinanceAction(reqHeaders, "finance.manage_parties");
  if (!guard.ok) return { success: false, error: guard.error };

  try {
    const data = await partyCategoryService.upsertParty(payload, guard.actor);
    revalidatePath("/admin/keuangan/pihak");
    revalidatePath("/admin/keuangan/transaksi");
    return { success: true, data };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal menyimpan data pihak terkait.");
  }
}

export async function deletePartyAction(id: string): Promise<FinanceMutationResult> {
  const reqHeaders = await headers();
  const guard = await guardFinanceAction(reqHeaders, "finance.manage_parties");
  if (!guard.ok) return { success: false, error: guard.error };

  try {
    await partyCategoryService.deleteParty(id, guard.actor);
    revalidatePath("/admin/keuangan/pihak");
    return { success: true };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal menghapus data pihak terkait.");
  }
}

export async function upsertCategoryAction(
  payload: unknown
): Promise<FinanceMutationResult<TransactionCategoryItem>> {
  const reqHeaders = await headers();
  const guard = await guardFinanceAction(reqHeaders, "finance.manage_categories");
  if (!guard.ok) return { success: false, error: guard.error };

  try {
    const data = await partyCategoryService.upsertCategory(payload, guard.actor);
    revalidatePath("/admin/keuangan/kategori");
    revalidatePath("/admin/keuangan/transaksi");
    return { success: true, data };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal menyimpan kategori transaksi.");
  }
}
