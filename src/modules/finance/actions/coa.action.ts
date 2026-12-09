"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { guardFinanceAction, toFinanceErrorResult } from "../lib/action-guard";
import {
  upsertCashBankSchema,
  upsertCoaSchema,
  type UpsertCashBankInput,
  type UpsertCoaInput,
} from "../schemas/ledger-schemas";
import { coaService } from "../services/coa.service";
import type { CoaValidationStatus, FinanceMutationResult } from "../types";

export async function validateCoaBySuperAdminAction(
  validated: boolean
): Promise<FinanceMutationResult<CoaValidationStatus>> {
  const guard = await guardFinanceAction(await headers(), "settings.manage", 5);
  if (!guard.ok) {
    return {
      success: false,
      error: guard.error,
      requiresReauth: guard.requiresReauth,
    };
  }

  const isSuperAdmin = guard.context.roles.some((r) => r.code === "SUPER_ADMIN");
  if (!isSuperAdmin) {
    return {
      success: false,
      error: "Hanya Super Admin yang dapat menandai bagan akun telah divalidasi akuntan.",
    };
  }

  try {
    const data = await coaService.markCoaValidated(validated, guard.actor);
    revalidatePath("/admin/keuangan", "layout");
    revalidatePath("/admin/keuangan/akun");
    return { success: true, data };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal memperbarui status validasi COA.");
  }
}

export async function upsertCoaAccountAction(
  input: UpsertCoaInput
): Promise<FinanceMutationResult<{ id: string }>> {
  const guard = await guardFinanceAction(await headers(), "coa.manage");
  if (!guard.ok) return { success: false, error: guard.error };

  const parsed = upsertCoaSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Data akun COA tidak valid.",
    };
  }

  try {
    const data = await coaService.upsertAccount(parsed.data, guard.actor);
    revalidatePath("/admin/keuangan/akun");
    return { success: true, data };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal menyimpan akun COA.");
  }
}

export async function upsertCashBankAccountAction(
  input: UpsertCashBankInput
): Promise<FinanceMutationResult<{ id: string }>> {
  const guard = await guardFinanceAction(await headers(), "coa.manage");
  if (!guard.ok) return { success: false, error: guard.error };

  const parsed = upsertCashBankSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Data rekening kas/bank tidak valid.",
    };
  }

  try {
    const data = await coaService.upsertCashBankAccount(parsed.data, guard.actor);
    revalidatePath("/admin/keuangan/akun");
    return { success: true, data };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal menyimpan rekening kas/bank.");
  }
}
