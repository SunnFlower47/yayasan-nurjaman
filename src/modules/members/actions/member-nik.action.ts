"use server";

import { headers } from "next/headers";
import { guardMemberAction, toMemberErrorResult } from "../lib/action-guard";
import { nikLookupSchema, revealNikSchema } from "../schemas/member-schemas";
import { memberService } from "../services/member.service";
import type { MemberMutationResult, MemberSummaryItem } from "../types";

export async function searchMemberByNikAction(
  rawNik: string
): Promise<MemberMutationResult<MemberSummaryItem | null>> {
  const guard = await guardMemberAction(await headers(), "members.view");
  if (!guard.ok) return { success: false, error: guard.error };

  const parsed = nikLookupSchema.safeParse({ nik: rawNik });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Format NIK 16 digit tidak valid.",
    };
  }

  try {
    const found = await memberService.findByExactNik(parsed.data.nik);
    return { success: true, data: found };
  } catch (err: unknown) {
    return toMemberErrorResult(err, "Gagal mencari anggota berdasarkan NIK.");
  }
}

export async function revealMemberNikAction(
  memberId: string
): Promise<MemberMutationResult<{ nik: string }>> {
  const guard = await guardMemberAction(await headers(), "members.view_nik", 5);
  if (!guard.ok) {
    return {
      success: false,
      error: guard.error,
      requiresReauth: guard.requiresReauth,
    };
  }

  const parsed = revealNikSchema.safeParse({ memberId });
  if (!parsed.success) {
    return { success: false, error: "ID anggota tidak valid." };
  }

  try {
    const data = await memberService.revealFullNik(parsed.data.memberId, guard.actor);
    return { success: true, data };
  } catch (err: unknown) {
    return toMemberErrorResult(err, "Gagal membuka NIK anggota.");
  }
}
