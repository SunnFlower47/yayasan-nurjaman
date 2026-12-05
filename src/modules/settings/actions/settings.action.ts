"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { AppError, ForbiddenError } from "@/lib/errors";
import { getClientIp, requirePermission, verifyActionOrigin } from "@/modules/auth";
import {
  ktaNumberFormatSchema,
  type KtaFormatWithSequence,
  type KtaNumberFormatConfig,
} from "../schemas/kta-format.schema";
import { settingsService, type SettingsActorContext } from "../services/settings.service";

export interface SettingsMutationResult<T = undefined> {
  success: boolean;
  data?: T | undefined;
  error?: string | undefined;
}

async function authorizeSettingsManage(): Promise<
  { ok: true; actor: SettingsActorContext } | { ok: false; error: string }
> {
  const reqHeaders = await headers();
  if (!verifyActionOrigin(reqHeaders)) {
    return { ok: false, error: "Permintaan dari asal (origin) tidak sah." };
  }
  try {
    const ctx = await requirePermission("settings.manage");
    return {
      ok: true,
      actor: {
        actorUserId: ctx.sessionWithUser.userId,
        actorUsername: ctx.sessionWithUser.user.username,
        ip: getClientIp(reqHeaders),
        userAgent: reqHeaders.get("user-agent") || undefined,
        requestId: reqHeaders.get("x-request-id") || undefined,
      },
    };
  } catch (err: unknown) {
    if (err instanceof ForbiddenError) {
      return { ok: false, error: err.message };
    }
    throw err;
  }
}

export async function updateKtaFormatAction(
  input: KtaNumberFormatConfig
): Promise<SettingsMutationResult<KtaFormatWithSequence>> {
  const auth = await authorizeSettingsManage();
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = ktaNumberFormatSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Konfigurasi format KTA tidak valid.",
    };
  }

  try {
    const data = await settingsService.updateKtaFormatSetting(parsed.data, auth.actor);
    revalidatePath("/admin/pengaturan");
    revalidatePath("/admin/anggota");
    return { success: true, data };
  } catch (err: unknown) {
    const msg =
      err instanceof AppError && err.isOperational
        ? err.message
        : "Gagal menyimpan pengaturan format nomor KTA.";
    return { success: false, error: msg };
  }
}
