import { requirePermission, requireUser } from "@/modules/auth";
import { ForbiddenError } from "@/lib/errors";
import { verifyActionOrigin } from "@/modules/auth/helpers/origin-checker";
import { getClientIp } from "@/modules/auth/helpers/ip";
import type { ProfileAuditContext } from "../types";

export interface GuardedActionActor {
  ok: true;
  actor: { id: string; username: string };
  context: ProfileAuditContext;
}

export interface GuardedActionRejected {
  ok: false;
  error: string;
}

/**
 * Memverifikasi origin, sesi penuh 2FA, dan izin profile.update untuk aksi mutasi profil.
 */
export async function guardProfileUpdateAction(
  reqHeaders: Headers
): Promise<GuardedActionActor | GuardedActionRejected> {
  if (!verifyActionOrigin(reqHeaders)) {
    return { ok: false, error: "Permintaan dari asal (origin) tidak sah." };
  }

  const session = await requireUser();
  try {
    await requirePermission("profile.update");
  } catch (err: unknown) {
    if (err instanceof ForbiddenError) {
      return { ok: false, error: err.message };
    }
    throw err;
  }

  return {
    ok: true,
    actor: { id: session.userId, username: session.user.username },
    context: {
      ip: getClientIp(reqHeaders),
      userAgent: reqHeaders.get("user-agent") || undefined,
      requestId: reqHeaders.get("x-request-id") || undefined,
    },
  };
}
