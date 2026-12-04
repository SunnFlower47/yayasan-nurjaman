import {
  securityEventRepository,
  sessionService,
  twoFactorService,
  passwordService,
} from "@/modules/auth";
import { writeAudit } from "@/modules/audit";
import { NotFoundError } from "@/lib/errors";
import { generateTemporaryPassword } from "../lib/temp-password";
import { userAdminReadRepository } from "../repositories/user-admin-read.repository";
import { userAdminRepository } from "../repositories/user-admin.repository";
import type { UserActorContext } from "../types";
import { ensureNotSelfMutation } from "./user-security-guards";

export class UserCredentialAdminService {
  async resetPassword(
    userId: string,
    actor: UserActorContext
  ): Promise<{ tempPassword: string; sessionsRevoked: number }> {
    const existing = await userAdminReadRepository.findDetailById(userId);
    if (!existing) throw new NotFoundError("Akun pengguna tidak ditemukan.");

    const tempPassword = generateTemporaryPassword({
      username: existing.username,
      email: existing.email,
    });
    const passwordHash = await passwordService.hash(tempPassword);
    const { sessionsRevoked } = await userAdminRepository.resetPasswordAndRevoke(
      userId,
      passwordHash
    );

    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "users.reset_password",
      entityType: "users",
      entityId: userId,
      after: { mustChangePassword: true, sessionsRevoked },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
    await securityEventRepository.record("SESSION_REVOKED", {
      userId,
      ip: actor.ip,
      userAgent: actor.userAgent,
      details: {
        reason: "PASSWORD_RESET_BY_ADMIN",
        actorUserId: actor.actorUserId,
        count: sessionsRevoked,
      },
    });
    return { tempPassword, sessionsRevoked };
  }

  async resetTwoFactor(userId: string, actor: UserActorContext): Promise<void> {
    ensureNotSelfMutation(actor.actorUserId, userId, "mengatur ulang 2FA");
    const existing = await userAdminReadRepository.findDetailById(userId);
    if (!existing) throw new NotFoundError("Akun pengguna tidak ditemukan.");

    await twoFactorService.resetTwoFactor(userId, {
      id: actor.actorUserId,
      ...(actor.ip ? { ip: actor.ip } : {}),
      ...(actor.userAgent ? { userAgent: actor.userAgent } : {}),
    });
    await securityEventRepository.record("TWO_FACTOR_CHANGED", {
      userId,
      ip: actor.ip,
      userAgent: actor.userAgent,
      details: { action: "RESET_BY_ADMIN", actorUserId: actor.actorUserId },
    });
    await securityEventRepository.record("SESSION_REVOKED", {
      userId,
      ip: actor.ip,
      userAgent: actor.userAgent,
      details: { reason: "RESET_2FA_BY_ADMIN", actorUserId: actor.actorUserId },
    });
  }

  async revokeSession(
    userId: string,
    sessionId: string,
    actor: UserActorContext
  ): Promise<number> {
    const count = await sessionService.revokeUserSessionById(
      sessionId,
      userId,
      "REVOKED_BY_ADMIN"
    );
    if (count > 0) {
      await writeAudit({
        actorUserId: actor.actorUserId,
        action: "users.revoke_session",
        entityType: "sessions",
        entityId: sessionId,
        after: { targetUserId: userId, revoked: true },
        ip: actor.ip,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      });
      await securityEventRepository.record("SESSION_REVOKED", {
        userId,
        ip: actor.ip,
        userAgent: actor.userAgent,
        details: { sessionId, actorUserId: actor.actorUserId },
      });
    }
    return count;
  }

  async revokeAllSessions(userId: string, actor: UserActorContext): Promise<number> {
    const count = await sessionService.revokeAllUserSessions(
      userId,
      "REVOKED_ALL_BY_ADMIN"
    );
    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "users.revoke_all_sessions",
      entityType: "users",
      entityId: userId,
      after: { sessionsRevoked: count },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
    await securityEventRepository.record("SESSION_REVOKED", {
      userId,
      ip: actor.ip,
      userAgent: actor.userAgent,
      details: { reason: "REVOKED_ALL_BY_ADMIN", actorUserId: actor.actorUserId, count },
    });
    return count;
  }

  async updateMemberLink(
    params: { userId: string; version: number; memberId: string | null },
    actor: UserActorContext
  ): Promise<void> {
    const before = await userAdminReadRepository.findDetailById(params.userId);
    if (!before) throw new NotFoundError("Akun pengguna tidak ditemukan.");

    await userAdminRepository.updateMemberLink(params);

    await writeAudit({
      actorUserId: actor.actorUserId,
      action: params.memberId ? "users.link_member" : "users.unlink_member",
      entityType: "users",
      entityId: params.userId,
      before: { memberId: before.memberId },
      after: { memberId: params.memberId },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
  }
}

export const userCredentialAdminService = new UserCredentialAdminService();
