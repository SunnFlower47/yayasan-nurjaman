"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { guardMemberAction, toMemberErrorResult } from "../lib/action-guard";
import {
  createMemberSchema,
  softDeleteMemberSchema,
  updateMemberSchema,
  type CreateMemberInput,
  type UpdateMemberInput,
} from "../schemas/member-schemas";
import { memberService } from "../services/member.service";
import type { MemberMutationResult } from "../types";

export async function createMemberAction(
  input: CreateMemberInput
): Promise<MemberMutationResult<{ id: string; memberNo: string; ktaNo: string | null }>> {
  const guard = await guardMemberAction(await headers(), "members.create");
  if (!guard.ok) return { success: false, error: guard.error };

  const parsed = createMemberSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Data pendaftaran anggota tidak valid.",
    };
  }

  try {
    const data = await memberService.createMember(parsed.data, guard.actor);
    revalidatePath("/admin/anggota");
    return { success: true, data };
  } catch (err: unknown) {
    return toMemberErrorResult(err, "Gagal mendaftarkan anggota baru.");
  }
}

export async function updateMemberAction(
  input: UpdateMemberInput
): Promise<MemberMutationResult> {
  const guard = await guardMemberAction(await headers(), "members.update");
  if (!guard.ok) return { success: false, error: guard.error };

  const parsed = updateMemberSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Data pembaruan anggota tidak valid.",
    };
  }

  try {
    await memberService.updateMember(parsed.data, guard.actor);
    revalidatePath("/admin/anggota");
    revalidatePath(`/admin/anggota/${parsed.data.memberId}`);
    return { success: true };
  } catch (err: unknown) {
    return toMemberErrorResult(err, "Gagal memperbarui profil anggota.");
  }
}

export async function softDeleteMemberAction(input: {
  memberId: string;
  version: number;
}): Promise<MemberMutationResult> {
  const guard = await guardMemberAction(await headers(), "members.delete");
  if (!guard.ok) return { success: false, error: guard.error };

  const parsed = softDeleteMemberSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Permintaan hapus anggota tidak valid." };
  }

  try {
    await memberService.softDeleteMember(
      parsed.data.memberId,
      parsed.data.version,
      guard.actor
    );
    revalidatePath("/admin/anggota");
    return { success: true };
  } catch (err: unknown) {
    return toMemberErrorResult(err, "Gagal menghapus data anggota.");
  }
}
