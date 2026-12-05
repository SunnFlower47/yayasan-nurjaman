"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { guardFinanceAction, toFinanceErrorResult } from "../lib/action-guard";
import {
  closePeriodSchema,
  createFiscalYearSchema,
  reopenPeriodSchema,
} from "../schemas/ledger-schemas";
import { periodService } from "../services/period.service";
import type { FinanceMutationResult } from "../types";

export async function createFiscalYearAction(
  year: number
): Promise<FinanceMutationResult<{ id: string; code: string }>> {
  const guard = await guardFinanceAction(await headers(), "period.close", 5);
  if (!guard.ok) {
    return {
      success: false,
      error: guard.error,
      requiresReauth: guard.requiresReauth,
    };
  }

  const parsed = createFiscalYearSchema.safeParse({ year });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Tahun tidak valid.",
    };
  }

  try {
    const data = await periodService.createFiscalYear(parsed.data.year, guard.actor);
    revalidatePath("/admin/keuangan/periode");
    return { success: true, data };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal membuat tahun buku baru.");
  }
}

export async function closePeriodAction(
  periodId: string
): Promise<FinanceMutationResult> {
  const guard = await guardFinanceAction(await headers(), "period.close", 5);
  if (!guard.ok) {
    return {
      success: false,
      error: guard.error,
      requiresReauth: guard.requiresReauth,
    };
  }

  const parsed = closePeriodSchema.safeParse({ periodId });
  if (!parsed.success) {
    return { success: false, error: "ID periode tidak valid." };
  }

  try {
    await periodService.closePeriod(parsed.data.periodId, guard.actor);
    revalidatePath("/admin/keuangan/periode");
    return { success: true };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal menutup periode akuntansi.");
  }
}

export async function reopenPeriodAction(input: {
  periodId: string;
  reason: string;
}): Promise<FinanceMutationResult> {
  const guard = await guardFinanceAction(await headers(), "period.reopen", 5);
  if (!guard.ok) {
    return {
      success: false,
      error: guard.error,
      requiresReauth: guard.requiresReauth,
    };
  }

  const parsed = reopenPeriodSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Alasan pembukaan kembali wajib diisi.",
    };
  }

  try {
    await periodService.reopenPeriod(
      parsed.data.periodId,
      parsed.data.reason,
      guard.actor
    );
    revalidatePath("/admin/keuangan/periode");
    return { success: true };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal membuka kembali periode akuntansi.");
  }
}
