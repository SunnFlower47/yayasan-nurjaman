import { execSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { hash } from "@node-rs/argon2";
import { encryptColumn } from "../../../src/lib/crypto";
import {
  generateSessionToken,
  hashSessionToken,
} from "../../../src/modules/auth/helpers/token";

const e2eDbUrl =
  process.env["E2E_DATABASE_URL"] ||
  "postgresql://postgres:postgres_master_pass_123!@localhost:5432/yayasan_e2e_db?schema=public";

export const isProdE2eTarget =
  process.env["NEXT_PUBLIC_APP_URL"]?.startsWith("https://") ||
  process.env["NODE_ENV"] === "production";

const prisma = new PrismaClient({
  datasources: { db: { url: e2eDbUrl } },
});

function runProdSql(sql: string): void {
  execSync("docker exec -i yayasan_postgres_prod psql -U postgres -d yayasan_db", {
    input: sql,
    stdio: ["pipe", "pipe", "pipe"],
  });
}

export async function createE2eActorWithSession(params: {
  username: string;
  name: string;
  roleCode: string;
  password: string;
  reauthMinutesAgo?: number;
}): Promise<{ userId: string; token: string; rawTotpSecret: Buffer }> {
  const passwordHash = await hash(params.password, {
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 4,
    algorithm: 2,
  });
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const rawTotpSecret = randomBytes(20);
  const reauthAt = new Date(Date.now() - (params.reauthMinutesAgo ?? 0) * 60_000);
  const now = new Date();
  const idleExpires = new Date(Date.now() + 3600_000);
  const absExpires = new Date(Date.now() + 28800_000);

  if (isProdE2eTarget) {
    const userId = randomUUID();
    const encSecret = encryptColumn(rawTotpSecret, {
      table: "two_factor_secrets",
      column: "secret",
      rowId: userId,
    });
    runProdSql(`
      INSERT INTO users (id, username, email, name, password_hash, must_change_password, status, created_at, updated_at)
      VALUES ('${userId}', '${params.username}', '${params.username}@test.local', '${params.name}', '${passwordHash}', false, 'ACTIVE', NOW(), NOW());
      INSERT INTO user_roles (user_id, role_id, assigned_by)
      SELECT '${userId}', id, '${userId}' FROM roles WHERE code = '${params.roleCode}' LIMIT 1;
      INSERT INTO two_factor_secrets (id, user_id, secret, confirmed_at, created_at)
      VALUES (gen_random_uuid(), '${userId}', decode('${encSecret.toString("hex")}', 'hex'), NOW(), NOW());
      INSERT INTO sessions (id, user_id, token_hash, mfa_verified_at, reauth_at, idle_expires_at, absolute_expires_at, created_at, last_seen_at)
      VALUES (gen_random_uuid(), '${userId}', '${tokenHash}', NOW(), '${reauthAt.toISOString()}', '${idleExpires.toISOString()}', '${absExpires.toISOString()}', NOW(), NOW());
    `);
    return { userId, token, rawTotpSecret };
  }

  const role = await prisma.role.findUniqueOrThrow({ where: { code: params.roleCode } });
  const user = await prisma.user.create({
    data: {
      username: params.username,
      email: `${params.username}@test.local`,
      name: params.name,
      passwordHash,
      mustChangePassword: false,
      status: "ACTIVE",
    },
  });
  await prisma.userRole.create({
    data: { userId: user.id, roleId: role.id, assignedBy: user.id },
  });
  const encSecret = encryptColumn(rawTotpSecret, {
    table: "two_factor_secrets",
    column: "secret",
    rowId: user.id,
  });
  await prisma.twoFactorSecret.create({
    data: { userId: user.id, secret: Uint8Array.from(encSecret), confirmedAt: now },
  });
  await prisma.session.create({
    data: {
      userId: user.id,
      tokenHash,
      mfaVerifiedAt: now,
      reauthAt,
      idleExpiresAt: idleExpires,
      absoluteExpiresAt: absExpires,
    },
  });
  return { userId: user.id, token, rawTotpSecret };
}

export async function cleanupE2eUsersByUsernames(usernames: string[]): Promise<void> {
  if (usernames.length === 0) return;
  if (isProdE2eTarget) {
    const quoted = usernames.map((u) => `'${u}'`).join(",");
    runProdSql(`
      DELETE FROM audit_logs WHERE actor_user_id IN (SELECT id FROM users WHERE username IN (${quoted}))
        OR entity_id IN (SELECT id::text FROM users WHERE username IN (${quoted}));
      DELETE FROM security_events WHERE user_id IN (SELECT id FROM users WHERE username IN (${quoted}));
      DELETE FROM user_roles WHERE assigned_by IN (SELECT id FROM users WHERE username IN (${quoted}))
        OR user_id IN (SELECT id FROM users WHERE username IN (${quoted}));
      DELETE FROM two_factor_recovery_codes WHERE user_id IN (SELECT id FROM users WHERE username IN (${quoted}));
      DELETE FROM two_factor_secrets WHERE user_id IN (SELECT id FROM users WHERE username IN (${quoted}));
      DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE username IN (${quoted}));
      DELETE FROM users WHERE username IN (${quoted});
    `);
    return;
  }

  const users = await prisma.user.findMany({
    where: { username: { in: usernames } },
    select: { id: true },
  });
  const ids = users.map((u) => u.id);
  if (ids.length === 0) return;

  await prisma.session.deleteMany({ where: { userId: { in: ids } } });
  await prisma.userRole.deleteMany({
    where: { OR: [{ userId: { in: ids } }, { assignedBy: { in: ids } }] },
  });
  await prisma.twoFactorRecoveryCode.deleteMany({ where: { userId: { in: ids } } });
  await prisma.twoFactorSecret.deleteMany({ where: { userId: { in: ids } } });
  await prisma.auditLog.deleteMany({
    where: { OR: [{ actorUserId: { in: ids } }, { entityId: { in: ids } }] },
  });
  await prisma.securityEvent.deleteMany({ where: { userId: { in: ids } } });

  try {
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
  } catch {
    // Antisipasi penulisan securityEvent/auditLog dari request SSR yang baru selesai
    await new Promise((resolve) => setTimeout(resolve, 150));
    await prisma.auditLog.deleteMany({
      where: { OR: [{ actorUserId: { in: ids } }, { entityId: { in: ids } }] },
    });
    await prisma.securityEvent.deleteMany({ where: { userId: { in: ids } } });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
  }
}
