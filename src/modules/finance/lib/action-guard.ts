import {
  getClientIp,
  ReauthRequiredError,
  requirePermission,
  requireRecentReauth,
  verifyActionOrigin,
  type PermissionContext,
  type SystemPermissionCode,
} from "@/modules/auth";
import { AppError, ForbiddenError } from "@/lib/errors";
import type { FinanceActorContext, FinanceMutationResult } from "../types";

export interface FinanceGuardSuccess {
  ok: true;
  context: PermissionContext;
  actor: FinanceActorContext;
}

export interface FinanceGuardFailure {
  ok: false;
  error: string;
  requiresReauth?: boolean | undefined;
}

export async function guardFinanceAction(
  reqHeaders: Headers,
  permissionCode: SystemPermissionCode,
  reauthMaxAgeMinutes?: number
): Promise<FinanceGuardSuccess | FinanceGuardFailure> {
  if (!verifyActionOrigin(reqHeaders)) {
    return { ok: false, error: "Permintaan dari asal (origin) tidak sah." };
  }

  let context: PermissionContext;
  try {
    context = await requirePermission(permissionCode);
  } catch (err: unknown) {
    if (err instanceof ForbiddenError) {
      return { ok: false, error: err.message };
    }
    throw err;
  }

  if (reauthMaxAgeMinutes !== undefined) {
    try {
      await requireRecentReauth(context.sessionWithUser, reauthMaxAgeMinutes);
    } catch (err: unknown) {
      if (err instanceof ReauthRequiredError) {
        return {
          ok: false,
          requiresReauth: true,
          error:
            "Konfirmasi ulang kata sandi dan kode 2FA (dalam 5 menit terakhir) diperlukan.",
        };
      }
      throw err;
    }
  }

  return {
    ok: true,
    context,
    actor: {
      actorUserId: context.sessionWithUser.userId,
      actorUsername: context.sessionWithUser.user.username,
      ip: getClientIp(reqHeaders),
      userAgent: reqHeaders.get("user-agent") || undefined,
      requestId: reqHeaders.get("x-request-id") || undefined,
    },
  };
}

export function toFinanceErrorResult<T = undefined>(
  err: unknown,
  fallback: string
): FinanceMutationResult<T> {
  if (err instanceof AppError && err.isOperational) {
    return { success: false, error: err.message };
  }
  return {
    success: false,
    error: err instanceof Error ? err.message : fallback,
  };
}
