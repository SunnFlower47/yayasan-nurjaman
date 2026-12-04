"use server";

/**
 * src/modules/auth/actions/reauthenticate.action.ts
 * Server Action untuk step-up re-autentikasi (verifikasi sandi dan kode TOTP 6 digit).
 */

import { headers } from "next/headers";
import { requireUser } from "../helpers/require-user";
import { verifyActionOrigin } from "../helpers/origin-checker";
import { getClientIp } from "../helpers/ip";
import { reauthSchema } from "../schemas/reauth.schema";
import { rateLimitService } from "../services/rate-limit.service";
import { passwordService } from "../services/password.service";
import { twoFactorService } from "../services/two-factor.service";
import { sessionService } from "../services/session.service";
import { securityEventRepository } from "../repositories/security-event.repository";

export interface ReauthActionResult {
  success: boolean;
  error?: string | undefined;
  reauthenticatedAt?: string | undefined;
}

export async function reauthenticateAction(input: {
  password: string;
  totpCode: string;
}): Promise<ReauthActionResult> {
  const reqHeaders = await headers();
  if (!verifyActionOrigin(reqHeaders)) {
    return { success: false, error: "Permintaan dari asal (origin) tidak sah." };
  }

  const sessionWithUser = await requireUser();
  const parsed = reauthSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Data re-autentikasi tidak valid.",
    };
  }

  const quotaKey = `auth:reauth:${sessionWithUser.userId}`;
  const quota = await rateLimitService.consumeActionQuota(quotaKey, 8, 15 * 60 * 1000);
  if (!quota.allowed) {
    return {
      success: false,
      error:
        "Terlalu banyak percobaan verifikasi ulang. Silakan tunggu 15 menit sebelum mencoba lagi.",
    };
  }

  const ip = getClientIp(reqHeaders);
  const userAgent = reqHeaders.get("user-agent") || undefined;

  const passwordValid = await passwordService.verify(
    parsed.data.password,
    sessionWithUser.user.passwordHash
  );
  if (!passwordValid) {
    await securityEventRepository.record("MFA_FAILED", {
      userId: sessionWithUser.userId,
      ip,
      userAgent,
      details: { method: "STEP_UP_REAUTH", reason: "INVALID_PASSWORD" },
    });
    return { success: false, error: "Kata sandi saat ini tidak sesuai." };
  }

  const totpCheck = await twoFactorService.verifyCode(
    sessionWithUser.userId,
    parsed.data.totpCode,
    ip,
    userAgent
  );
  if (!totpCheck.valid) {
    return {
      success: false,
      error: totpCheck.error || "Kode TOTP tidak valid atau telah kedaluwarsa.",
    };
  }

  await rateLimitService.resetActionQuota(quotaKey);
  await sessionService.markReauthenticated(sessionWithUser.id);
  await securityEventRepository.record("MFA_VERIFIED", {
    userId: sessionWithUser.userId,
    ip,
    userAgent,
    details: { method: "STEP_UP_REAUTH" },
  });

  return { success: true, reauthenticatedAt: new Date().toISOString() };
}
