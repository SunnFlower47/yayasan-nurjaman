import { execSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";
import { hash } from "@node-rs/argon2";

const e2eDbUrl =
  process.env["E2E_DATABASE_URL"] ||
  "postgresql://postgres:postgres_master_pass_123!@localhost:5432/yayasan_e2e_db?schema=public";

const prisma = new PrismaClient({
  datasources: { db: { url: e2eDbUrl } },
});

export async function setupIsolatedTestUser(
  username: string,
  initialPassword: string
): Promise<void> {
  const passwordHash = await hash(initialPassword, {
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 4,
    algorithm: 2,
  });

  const isProdTarget =
    process.env["NEXT_PUBLIC_APP_URL"]?.startsWith("https://") ||
    process.env["NODE_ENV"] === "production";

  if (isProdTarget) {
    const container = "yayasan_postgres_prod";
    const sql = `
DELETE FROM rate_limit_counters;
DELETE FROM two_factor_recovery_codes WHERE user_id IN (SELECT id FROM users WHERE username = '${username}');
DELETE FROM two_factor_secrets WHERE user_id IN (SELECT id FROM users WHERE username = '${username}');
DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE username = '${username}');
DELETE FROM user_roles WHERE user_id IN (SELECT id FROM users WHERE username = '${username}');
DELETE FROM audit_logs WHERE actor_user_id IN (SELECT id FROM users WHERE username = '${username}');
DELETE FROM security_events WHERE user_id IN (SELECT id FROM users WHERE username = '${username}');
DELETE FROM users WHERE username = '${username}';
INSERT INTO users (id, username, email, name, password_hash, must_change_password, status, created_at, updated_at)
VALUES ('11111111-1111-1111-1111-111111111111', '${username}', '${username}@test.local', 'E2E Test User', '${passwordHash}', true, 'ACTIVE', NOW(), NOW());
INSERT INTO user_roles (user_id, role_id, assigned_by)
SELECT '11111111-1111-1111-1111-111111111111', id, '11111111-1111-1111-1111-111111111111'
FROM roles WHERE code = 'SUPER_ADMIN' LIMIT 1;
    `;
    execSync(`docker exec -i ${container} psql -U postgres -d yayasan_db`, {
      input: sql,
      stdio: ["pipe", "pipe", "pipe"],
    });
    return;
  }

  try {
    const superAdminRole = await prisma.role.findFirst({
      where: { code: "SUPER_ADMIN" },
    });

    const existing = await prisma.user.findFirst({ where: { username } });

    if (existing) {
      await prisma.twoFactorRecoveryCode.deleteMany({ where: { userId: existing.id } });
      await prisma.twoFactorSecret.deleteMany({ where: { userId: existing.id } });
      await prisma.session.deleteMany({ where: { userId: existing.id } });
      await prisma.user.update({
        where: { id: existing.id },
        data: {
          passwordHash,
          mustChangePassword: true,
          status: "ACTIVE",
          deletedAt: null,
        },
      });

      if (superAdminRole) {
        await prisma.userRole.upsert({
          where: {
            userId_roleId: {
              userId: existing.id,
              roleId: superAdminRole.id,
            },
          },
          update: {},
          create: {
            userId: existing.id,
            roleId: superAdminRole.id,
            assignedBy: existing.id,
          },
        });
      }
    } else {
      const newUser = await prisma.user.create({
        data: {
          username,
          email: `${username}@test.local`,
          name: "E2E Test User",
          passwordHash,
          mustChangePassword: true,
          status: "ACTIVE",
        },
      });

      if (superAdminRole) {
        await prisma.userRole.create({
          data: {
            userId: newUser.id,
            roleId: superAdminRole.id,
            assignedBy: newUser.id,
          },
        });
      }
    }
  } catch {
    const container =
      process.env.NODE_ENV === "production"
        ? "yayasan_postgres_prod"
        : "yayasan_postgres_dev";
    const sql = `
      DO $$
      DECLARE
        v_role_id uuid;
        v_user_id uuid;
      BEGIN
        SELECT id INTO v_role_id FROM roles WHERE code = 'SUPER_ADMIN' LIMIT 1;
        SELECT id INTO v_user_id FROM users WHERE username = '${username}' LIMIT 1;

        IF v_user_id IS NOT NULL THEN
          DELETE FROM two_factor_recovery_codes WHERE user_id = v_user_id;
          DELETE FROM two_factor_secrets WHERE user_id = v_user_id;
          DELETE FROM sessions WHERE user_id = v_user_id;
          UPDATE users SET password_hash = '${passwordHash}', must_change_password = true, status = 'ACTIVE', deleted_at = NULL WHERE id = v_user_id;
        ELSE
          INSERT INTO users (id, username, email, name, password_hash, must_change_password, status, created_at, updated_at)
          VALUES (gen_random_uuid(), '${username}', '${username}@test.local', 'E2E Test User', '${passwordHash}', true, 'ACTIVE', NOW(), NOW())
          RETURNING id INTO v_user_id;
        END IF;

        IF v_role_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM user_roles WHERE user_id = v_user_id AND role_id = v_role_id) THEN
          INSERT INTO user_roles (user_id, role_id, assigned_by, created_at)
          VALUES (v_user_id, v_role_id, v_user_id, NOW());
        END IF;
      END
      $$;
    `;
    execSync(`docker exec -i ${container} psql -U postgres -d yayasan_db`, {
      input: sql,
      stdio: ["pipe", "pipe", "pipe"],
    });
  }
}

export async function cleanupIsolatedTestUser(username: string): Promise<void> {
  const isProdTarget =
    process.env["NEXT_PUBLIC_APP_URL"]?.startsWith("https://") ||
    process.env["NODE_ENV"] === "production";

  if (isProdTarget) {
    const container = "yayasan_postgres_prod";
    const sql = `
DELETE FROM two_factor_recovery_codes WHERE user_id IN (SELECT id FROM users WHERE username = '${username}');
DELETE FROM two_factor_secrets WHERE user_id IN (SELECT id FROM users WHERE username = '${username}');
DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE username = '${username}');
DELETE FROM user_roles WHERE user_id IN (SELECT id FROM users WHERE username = '${username}');
DELETE FROM audit_logs WHERE actor_user_id IN (SELECT id FROM users WHERE username = '${username}');
DELETE FROM security_events WHERE user_id IN (SELECT id FROM users WHERE username = '${username}');
DELETE FROM users WHERE username = '${username}';
    `;
    execSync(`docker exec -i ${container} psql -U postgres -d yayasan_db`, {
      input: sql,
      stdio: ["pipe", "pipe", "pipe"],
    });
    return;
  }

  try {
    const existing = await prisma.user.findFirst({ where: { username } });
    if (existing) {
      await prisma.twoFactorRecoveryCode.deleteMany({ where: { userId: existing.id } });
      await prisma.twoFactorSecret.deleteMany({ where: { userId: existing.id } });
      await prisma.session.deleteMany({ where: { userId: existing.id } });
      await prisma.user.update({
        where: { id: existing.id },
        data: { status: "DISABLED", deletedAt: new Date() },
      });
    }
  } catch {
    const container =
      process.env.NODE_ENV === "production"
        ? "yayasan_postgres_prod"
        : "yayasan_postgres_dev";
    const sql = `
      DO $$
      DECLARE
        v_user_id uuid;
      BEGIN
        SELECT id INTO v_user_id FROM users WHERE username = '${username}' LIMIT 1;
        IF v_user_id IS NOT NULL THEN
          DELETE FROM two_factor_recovery_codes WHERE user_id = v_user_id;
          DELETE FROM two_factor_secrets WHERE user_id = v_user_id;
          DELETE FROM sessions WHERE user_id = v_user_id;
          UPDATE users SET status = 'DISABLED', deleted_at = NOW() WHERE id = v_user_id;
        END IF;
      END
      $$;
    `;
    execSync(`docker exec -i ${container} psql -U postgres -d yayasan_db`, {
      input: sql,
      stdio: ["pipe", "pipe", "pipe"],
    });
  } finally {
    try {
      await prisma.$disconnect();
    } catch {
      // ignore disconnect error
    }
  }
}
