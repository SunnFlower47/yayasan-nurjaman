"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { guardFinanceAction, toFinanceErrorResult } from "../lib/action-guard";
import { approvalService } from "../services/approval.service";
import type { ApprovalPolicyItem, FinanceMutationResult } from "../types";

export async function upsertApprovalPolicyAction(
  payload: unknown
): Promise<FinanceMutationResult<ApprovalPolicyItem>> {
  const reqHeaders = await headers();
  const guard = await guardFinanceAction(reqHeaders, "finance.manage_policies", 5);
  if (!guard.ok) {
    return { success: false, error: guard.error, requiresReauth: guard.requiresReauth };
  }

  try {
    const data = await approvalService.upsertPolicy(payload, guard.actor);
    revalidatePath("/admin/keuangan/kebijakan-approval");
    return { success: true, data };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal menyimpan kebijakan approval.");
  }
}

export async function decideApprovalAction(
  payload: unknown
): Promise<
  FinanceMutationResult<{ requestStatus: string; transactionId: string | null }>
> {
  const reqHeaders = await headers();
  const guard = await guardFinanceAction(reqHeaders, "finance.approve");
  if (!guard.ok) return { success: false, error: guard.error };

  try {
    const data = await approvalService.decideRequest(payload, guard.actor);
    revalidatePath("/admin/keuangan/transaksi");
    revalidatePath("/admin/keuangan/kebijakan-approval");
    if (data.transactionId) {
      revalidatePath(`/admin/keuangan/transaksi/${data.transactionId}`);
    }
    return { success: true, data };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal memproses keputusan approval.");
  }
}
