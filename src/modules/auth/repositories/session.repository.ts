/**
 * src/modules/auth/repositories/session.repository.ts
 * Akses basis data untuk manajemen siklus hidup sesi pengguna (tabel sessions).
 */

import { db } from "@/lib/db";
import type { Session, User } from "@prisma/client";

export interface CreateSessionParams {
  userId: string;
  tokenHash: string;
  ip?: string | null | undefined;
  userAgent?: string | null | undefined;
  idleExpiresAt: Date;
  absoluteExpiresAt: Date;
}

export type SessionWithUser = Session & { user: User };

export interface ActiveSessionSummary {
  id: string;
  createdAt: Date;
  lastSeenAt: Date;
  idleExpiresAt: Date;
  absoluteExpiresAt: Date;
  ip: string | null;
  userAgent: string | null;
  mfaVerifiedAt: Date | null;
  reauthAt: Date | null;
}

export class SessionRepository {
  async create(params: CreateSessionParams): Promise<Session> {
    return db.session.create({
      data: {
        userId: params.userId,
        tokenHash: params.tokenHash,
        ip: params.ip || null,
        userAgent: params.userAgent || null,
        idleExpiresAt: params.idleExpiresAt,
        absoluteExpiresAt: params.absoluteExpiresAt,
      },
    });
  }

  async findActiveByTokenHash(tokenHash: string): Promise<SessionWithUser | null> {
    return db.session.findFirst({
      where: {
        tokenHash,
        revokedAt: null,
      },
      include: {
        user: true,
      },
    });
  }

  async updateActivity(sessionId: string, newIdleExpiresAt: Date): Promise<void> {
    await db.session.update({
      where: { id: sessionId },
      data: {
        lastSeenAt: new Date(),
        idleExpiresAt: newIdleExpiresAt,
      },
    });
  }

  async revoke(sessionId: string, reason: string): Promise<void> {
    await db.session.update({
      where: { id: sessionId },
      data: {
        revokedAt: new Date(),
        revokedReason: reason,
      },
    });
  }

  async revokeOtherSessions(
    userId: string,
    currentSessionId: string,
    reason: string
  ): Promise<number> {
    const result = await db.session.updateMany({
      where: {
        userId,
        id: { not: currentSessionId },
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
        revokedReason: reason,
      },
    });
    return result.count;
  }

  async revokeAllSessions(userId: string, reason: string): Promise<number> {
    const result = await db.session.updateMany({
      where: {
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
        revokedReason: reason,
      },
    });
    return result.count;
  }

  async setMfaVerified(sessionId: string): Promise<void> {
    await db.session.update({
      where: { id: sessionId },
      data: {
        mfaVerifiedAt: new Date(),
        reauthAt: new Date(),
      },
    });
  }

  async rotateToken(
    sessionId: string,
    newTokenHash: string,
    mfaVerified = true
  ): Promise<void> {
    const now = new Date();
    await db.session.update({
      where: { id: sessionId },
      data: {
        tokenHash: newTokenHash,
        lastSeenAt: now,
        reauthAt: now,
        ...(mfaVerified ? { mfaVerifiedAt: now } : {}),
      },
    });
  }

  async setReauthAt(sessionId: string): Promise<void> {
    await db.session.update({
      where: { id: sessionId },
      data: {
        reauthAt: new Date(),
      },
    });
  }

  async listActiveByUser(userId: string): Promise<ActiveSessionSummary[]> {
    const now = new Date();
    return db.session.findMany({
      where: {
        userId,
        revokedAt: null,
        absoluteExpiresAt: { gt: now },
        idleExpiresAt: { gt: now },
      },
      select: {
        id: true,
        createdAt: true,
        lastSeenAt: true,
        idleExpiresAt: true,
        absoluteExpiresAt: true,
        ip: true,
        userAgent: true,
        mfaVerifiedAt: true,
        reauthAt: true,
      },
      orderBy: { lastSeenAt: "desc" },
    });
  }

  async revokeByIdForUser(
    sessionId: string,
    userId: string,
    reason: string
  ): Promise<number> {
    const result = await db.session.updateMany({
      where: {
        id: sessionId,
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
        revokedReason: reason,
      },
    });
    return result.count;
  }
}

export const sessionRepository = new SessionRepository();
