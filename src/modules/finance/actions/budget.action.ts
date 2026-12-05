"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { guardFinanceAction, toFinanceErrorResult } from "../lib/action-guard";
import { budgetService } from "../services/budget.service";
import type { FinanceMutationResult } from "../types";

export async function createBudgetVersionAction(
  payload: unknown
): Promise<FinanceMutationResult<{ id: string; versionNo: number }>> {
  const reqHeaders = await headers();
  const guard = await guardFinanceAction(reqHeaders, "finance.manage_budgets");
  if (!guard.ok) return { success: false, error: guard.error };

  try {
    const data = await budgetService.createVersion(payload, guard.actor);
    revalidatePath("/admin/keuangan/anggaran");
    return { success: true, data };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal membuat versi anggaran.");
  }
}

export async function upsertBudgetLineAction(
  payload: unknown
): Promise<FinanceMutationResult> {
  const reqHeaders = await headers();
  const guard = await guardFinanceAction(reqHeaders, "finance.manage_budgets");
  if (!guard.ok) return { success: false, error: guard.error };

  try {
    await budgetService.upsertLine(payload, guard.actor);
    revalidatePath("/admin/keuangan/anggaran");
    return { success: true };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal menyimpan baris pagu anggaran.");
  }
}

export async function approveBudgetVersionAction(
  payload: unknown
): Promise<FinanceMutationResult> {
  const reqHeaders = await headers();
  const guard = await guardFinanceAction(reqHeaders, "finance.manage_budgets");
  if (!guard.ok) return { success: false, error: guard.error };

  try {
    await budgetService.approveVersion(payload, guard.actor);
    revalidatePath("/admin/keuangan/anggaran");
    return { success: true };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal mengunci/menyetujui anggaran.");
  }
}
