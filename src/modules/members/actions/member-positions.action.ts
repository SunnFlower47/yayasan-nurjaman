"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { guardMemberAction, toMemberErrorResult } from "../lib/action-guard";
import {
  addPositionHistorySchema,
  endPositionHistorySchema,
  upsertPositionSchema,
  type AddPositionHistoryInput,
  type UpsertPositionInput,
} from "../schemas/member-schemas";
import { positionService } from "../services/position.service";
import type { MemberMutationResult, MemberPositionItem } from "../types";

export async function addPositionHistoryAction(
  input: AddPositionHistoryInput
): Promise<MemberMutationResult<{ id: string }>> {
  const guard = await guardMemberAction(await headers(), "members.update");
  if (!guard.ok) return { success: false, error: guard.error };

  const parsed = addPositionHistorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Data periode jabatan tidak valid.",
    };
  }

  try {
    const data = await positionService.addMemberPositionHistory(parsed.data, guard.actor);
    revalidatePath(`/admin/anggota/${parsed.data.memberId}`);
    revalidatePath("/admin/anggota");
    return { success: true, data };
  } catch (err: unknown) {
    return toMemberErrorResult(err, "Gagal menambahkan riwayat jabatan.");
  }
}

export async function endPositionHistoryAction(input: {
  historyId: string;
  memberId: string;
  endDate: string;
}): Promise<MemberMutationResult> {
  const guard = await guardMemberAction(await headers(), "members.update");
  if (!guard.ok) return { success: false, error: guard.error };

  const parsed = endPositionHistorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Tanggal berakhir jabatan tidak valid.",
    };
  }

  try {
    await positionService.endMemberPositionHistory(parsed.data, guard.actor);
    revalidatePath(`/admin/anggota/${parsed.data.memberId}`);
    revalidatePath("/admin/anggota");
    return { success: true };
  } catch (err: unknown) {
    return toMemberErrorResult(err, "Gagal mengakhiri periode jabatan.");
  }
}

export async function upsertPositionAction(
  input: Omit<UpsertPositionInput, "sortOrder"> & { sortOrder: number | string }
): Promise<MemberMutationResult<MemberPositionItem>> {
  const guard = await guardMemberAction(await headers(), "positions.manage");
  if (!guard.ok) return { success: false, error: guard.error };

  const parsed = upsertPositionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Data master jabatan tidak valid.",
    };
  }

  try {
    const data = await positionService.upsertPosition(parsed.data, guard.actor);
    revalidatePath("/admin/jabatan");
    revalidatePath("/admin/anggota");
    return { success: true, data };
  } catch (err: unknown) {
    return toMemberErrorResult(err, "Gagal menyimpan master jabatan.");
  }
}
