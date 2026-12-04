"use server";

import { revalidateTag } from "next/cache";
import { headers } from "next/headers";
import {
  type UpdateFoundationProfileInput,
  updateFoundationProfileSchema,
} from "../schemas/profile.schema";
import { foundationProfileService } from "../services/profile.service";
import { OptimisticConcurrencyError } from "../repositories/profile.repository";
import { guardProfileUpdateAction } from "../lib/action-guard";
import type { FoundationProfileWithMedia } from "../types";

export interface UpdateProfileActionResult {
  success: boolean;
  profile?: FoundationProfileWithMedia | undefined;
  error?: string | undefined;
}

export async function updateProfileAction(
  input: UpdateFoundationProfileInput
): Promise<UpdateProfileActionResult> {
  const guard = await guardProfileUpdateAction(await headers());
  if (!guard.ok) {
    return { success: false, error: guard.error };
  }

  const parsed = updateFoundationProfileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Input profil yayasan tidak valid.",
    };
  }

  try {
    const updated = await foundationProfileService.updateProfile(
      parsed.data,
      guard.actor,
      guard.context
    );
    revalidateTag("foundation-profile");
    return { success: true, profile: updated };
  } catch (err: unknown) {
    if (err instanceof OptimisticConcurrencyError) {
      return { success: false, error: err.message };
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal memperbarui profil yayasan.",
    };
  }
}
