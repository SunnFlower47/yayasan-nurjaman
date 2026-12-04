"use server";

import { revalidateTag } from "next/cache";
import { headers } from "next/headers";
import {
  type UpdateSocialLinksInput,
  updateSocialLinksSchema,
} from "../schemas/social-link.schema";
import { foundationProfileService } from "../services/profile.service";
import { guardProfileUpdateAction } from "../lib/action-guard";

export interface ManageSocialLinksActionResult {
  success: boolean;
  error?: string | undefined;
}

export async function manageSocialLinksAction(
  input: UpdateSocialLinksInput
): Promise<ManageSocialLinksActionResult> {
  const guard = await guardProfileUpdateAction(await headers());
  if (!guard.ok) {
    return { success: false, error: guard.error };
  }

  const parsed = updateSocialLinksSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Input tautan sosial tidak valid.",
    };
  }

  try {
    await foundationProfileService.manageSocialLinks(
      parsed.data,
      guard.actor,
      guard.context
    );
    revalidateTag("foundation-profile");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal memperbarui tautan sosial.",
    };
  }
}
