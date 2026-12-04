"use server";

import { revalidateTag } from "next/cache";
import { headers } from "next/headers";
import {
  type UpdateMissionsInput,
  updateMissionsSchema,
} from "../schemas/mission.schema";
import { foundationProfileService } from "../services/profile.service";
import { guardProfileUpdateAction } from "../lib/action-guard";

export interface ManageMissionsActionResult {
  success: boolean;
  error?: string | undefined;
}

export async function manageMissionsAction(
  input: UpdateMissionsInput
): Promise<ManageMissionsActionResult> {
  const guard = await guardProfileUpdateAction(await headers());
  if (!guard.ok) {
    return { success: false, error: guard.error };
  }

  const parsed = updateMissionsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Input misi yayasan tidak valid.",
    };
  }

  try {
    await foundationProfileService.manageMissions(
      parsed.data,
      guard.actor,
      guard.context
    );
    revalidateTag("foundation-profile");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal memperbarui misi yayasan.",
    };
  }
}
