"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { guardFinanceAction, toFinanceErrorResult } from "../lib/action-guard";
import {
  createManualJournalSchema,
  postJournalSchema,
  voidJournalSchema,
  type CreateManualJournalInput,
} from "../schemas/ledger-schemas";
import { journalService } from "../services/journal.service";
import type { FinanceMutationResult } from "../types";

export async function createManualJournalAction(
  input: CreateManualJournalInput
): Promise<FinanceMutationResult<{ id: string }>> {
  const guard = await guardFinanceAction(await headers(), "journal.create");
  if (!guard.ok) return { success: false, error: guard.error };

  const parsed = createManualJournalSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Data jurnal manual tidak valid.",
    };
  }

  try {
    const data = await journalService.createManualDraft(
      {
        entryDate: parsed.data.entryDate,
        description: parsed.data.description,
        lines: parsed.data.lines.map((l) => ({
          accountId: l.accountId,
          debit: l.debit,
          credit: l.credit,
          memo: l.memo ?? null,
          netAssetClass: l.netAssetClass ?? null,
        })),
      },
      guard.actor
    );
    revalidatePath("/admin/keuangan/jurnal");
    return { success: true, data };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal membuat draf jurnal manual.");
  }
}

export async function postJournalEntryAction(input: {
  entryId: string;
  version: number;
}): Promise<FinanceMutationResult<{ entryNo: string }>> {
  const guard = await guardFinanceAction(await headers(), "journal.post");
  if (!guard.ok) return { success: false, error: guard.error };

  const parsed = postJournalSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Parameter posting jurnal tidak valid." };
  }

  try {
    const data = await journalService.postEntry(
      parsed.data.entryId,
      parsed.data.version,
      guard.actor
    );
    revalidatePath("/admin/keuangan/jurnal");
    revalidatePath(`/admin/keuangan/jurnal/${parsed.data.entryId}`);
    revalidatePath("/admin/keuangan/buku-besar");
    revalidatePath("/admin/keuangan/neraca-saldo");
    return { success: true, data };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal memposting jurnal.");
  }
}

export async function voidJournalEntryAction(input: {
  entryId: string;
  version: number;
  reason: string;
}): Promise<FinanceMutationResult<{ reversalEntryId: string; reversalEntryNo: string }>> {
  const guard = await guardFinanceAction(await headers(), "journal.void", 5);
  if (!guard.ok) {
    return {
      success: false,
      error: guard.error,
      requiresReauth: guard.requiresReauth,
    };
  }

  const parsed = voidJournalSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Parameter void jurnal tidak valid.",
    };
  }

  try {
    const data = await journalService.voidEntry(parsed.data, guard.actor);
    revalidatePath("/admin/keuangan/jurnal");
    revalidatePath(`/admin/keuangan/jurnal/${parsed.data.entryId}`);
    revalidatePath("/admin/keuangan/buku-besar");
    revalidatePath("/admin/keuangan/neraca-saldo");
    return { success: true, data };
  } catch (err: unknown) {
    return toFinanceErrorResult(err, "Gagal membatalkan jurnal.");
  }
}
