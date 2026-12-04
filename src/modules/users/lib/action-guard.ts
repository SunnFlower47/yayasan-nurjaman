import {
  getClientIp,
  hasPermission,
  ReauthRequiredError,
  requirePermission,
  requireRecentReauth,
  securityEventRepository,
  verifyActionOrigin,
  type PermissionContext,
  type SystemPermissionCode,
} from "@/modules/auth";
import { ForbiddenError } from "@/lib/errors";
import type { UserActorContext } from "../types";

export interface GuardSuccess {
  ok: true;
  context: PermissionContext;
  actor: UserActorContext;
}

export interface GuardFailure {
  ok: false;
  error: string;
  requiresReauth?: boolean | undefined;
}

export function extractActorContext(
  reqHeaders: Headers,
  context: PermissionContext
): UserActorContext {
  return {
    actorUserId: context.sessionWithUser.userId,
    actorUsername: context.sessionWithUser.user.username,
    ip: getClientIp(reqHeaders),
    userAgent: reqHeaders.get("user-agent") || undefined,
    requestId: reqHeaders.get("x-request-id") || undefined,
  };
}

export async function guardUserManagementAction(
  reqHeaders: Headers,
  permissionCode: SystemPermissionCode,
  reauthMaxAgeMinutes?: number
): Promise<GuardSuccess | GuardFailure> {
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
            "Konfirmasi ulang kata sandi dan kode 2FA (dalam 5 menit terakhir) diperlukan sebelum melakukan aksi ini.",
        };
      }
      throw err;
    }
  }

  return {
    ok: true,
    context,
    actor: extractActorContext(reqHeaders, context),
  };
}

export async function checkSuperAdminAssignmentPermission(
  actor: UserActorContext
): Promise<boolean> {
  const allowed = await hasPermission(actor.actorUserId, "users.manage_super_admin");
  if (!allowed) {
    await securityEventRepository.record("PERMISSION_DENIED", {
      userId: actor.actorUserId,
      ip: actor.ip,
      userAgent: actor.userAgent,
      details: { permission: "users.manage_super_admin" },
    });
  }
  return allowed;
}
