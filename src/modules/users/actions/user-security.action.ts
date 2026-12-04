"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { revokeSingleSessionSchema, userTargetSchema } from "../schemas/user-schemas";
import { guardUserManagementAction } from "../lib/action-guard";
import { toActionErrorResult } from "../lib/action-error";
import { userCredentialAdminService } from "../services/user-credential-admin.service";
import type { UserMutationResult } from "../types";

export async function resetUserPasswordAction(
  userId: string
): Promise<UserMutationResult<{ tempPassword: string; sessionsRevoked: number }>> {
  const guard = await guardUserManagementAction(
    await headers(),
    "users.reset_password",
    5
  );
  if (!guard.ok)
    return { success: false, error: guard.error, requiresReauth: guard.requiresReauth };

  const parsed = userTargetSchema.safeParse({ userId });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "ID pengguna tidak valid.",
    };
  }

  try {
    const data = await userCredentialAdminService.resetPassword(
      parsed.data.userId,
      guard.actor
    );
    revalidatePath(`/admin/pengguna/${parsed.data.userId}`);
    return { success: true, data };
  } catch (err: unknown) {
    return toActionErrorResult(err, "Gagal mereset kata sandi pengguna.");
  }
}

export async function resetUserTwoFactorAction(
  userId: string
): Promise<UserMutationResult> {
  const guard = await guardUserManagementAction(await headers(), "users.reset_2fa", 5);
  if (!guard.ok)
    return { success: false, error: guard.error, requiresReauth: guard.requiresReauth };

  const parsed = userTargetSchema.safeParse({ userId });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "ID pengguna tidak valid.",
    };
  }

  try {
    await userCredentialAdminService.resetTwoFactor(parsed.data.userId, guard.actor);
    revalidatePath(`/admin/pengguna/${parsed.data.userId}`);
    revalidatePath("/admin/pengguna");
    return { success: true };
  } catch (err: unknown) {
    return toActionErrorResult(err, "Gagal mereset kredensial 2FA pengguna.");
  }
}

export async function revokeUserSessionAction(input: {
  userId: string;
  sessionId: string;
}): Promise<UserMutationResult<{ count: number }>> {
  const guard = await guardUserManagementAction(await headers(), "users.revoke_sessions");
  if (!guard.ok) return { success: false, error: guard.error };

  const parsed = revokeSingleSessionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "ID sesi tidak valid.",
    };
  }

  try {
    const count = await userCredentialAdminService.revokeSession(
      parsed.data.userId,
      parsed.data.sessionId,
      guard.actor
    );
    revalidatePath(`/admin/pengguna/${parsed.data.userId}`);
    return { success: true, data: { count } };
  } catch (err: unknown) {
    return toActionErrorResult(err, "Gagal mencabut sesi pengguna.");
  }
}

export async function revokeAllUserSessionsAction(
  userId: string
): Promise<UserMutationResult<{ count: number }>> {
  const guard = await guardUserManagementAction(await headers(), "users.revoke_sessions");
  if (!guard.ok) return { success: false, error: guard.error };

  const parsed = userTargetSchema.safeParse({ userId });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "ID pengguna tidak valid.",
    };
  }

  try {
    const count = await userCredentialAdminService.revokeAllSessions(
      parsed.data.userId,
      guard.actor
    );
    revalidatePath(`/admin/pengguna/${parsed.data.userId}`);
    return { success: true, data: { count } };
  } catch (err: unknown) {
    return toActionErrorResult(err, "Gagal mencabut seluruh sesi pengguna.");
  }
}
