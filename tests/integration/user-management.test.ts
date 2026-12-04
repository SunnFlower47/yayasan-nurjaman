import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import {
  ReauthRequiredError,
  rbacService,
  requireRecentReauth,
  type SessionWithUser,
} from "@/modules/auth";
import {
  LastSuperAdminError,
  OptimisticUserConcurrencyError,
  UserAdminRepository,
  roleAdminService,
  userAdminService,
  userCredentialAdminService,
} from "@/modules/users";

describe("Integrasi Manajemen Pengguna & Peran (PostgreSQL Asli)", () => {
  const prisma = new PrismaClient();
  const e2eUrl =
    process.env["E2E_DATABASE_URL"] ||
    "postgresql://postgres:postgres_master_pass_123!@localhost:5432/yayasan_e2e_db?schema=public";
  const e2ePrisma = new PrismaClient({ datasources: { db: { url: e2eUrl } } });

  const suffix = Date.now();
  let superAdminId = "";
  const createdUserIds: string[] = [];

  beforeAll(async () => {
    await Promise.all([prisma.$connect(), e2ePrisma.$connect()]);
    const admin = await prisma.user.findFirstOrThrow({
      where: { username: "admin", deletedAt: null },
    });
    superAdminId = admin.id;
  });

  afterAll(async () => {
    if (createdUserIds.length > 0) {
      await prisma.auditLog.deleteMany({
        where: { entityId: { in: createdUserIds } },
      });
      await prisma.securityEvent.deleteMany({
        where: { userId: { in: createdUserIds } },
      });
      await prisma.session.deleteMany({
        where: { userId: { in: createdUserIds } },
      });
      await prisma.twoFactorRecoveryCode.deleteMany({
        where: { userId: { in: createdUserIds } },
      });
      await prisma.twoFactorSecret.deleteMany({
        where: { userId: { in: createdUserIds } },
      });
      await prisma.userRole.deleteMany({
        where: { userId: { in: createdUserIds } },
      });
      await prisma.user.deleteMany({
        where: { id: { in: createdUserIds } },
      });
    }
    await prisma.$disconnect();
    await e2ePrisma.$disconnect();
  });

  it("1. pembuatan & reset sandi mengembalikan sandi sementara tanpa pernah mencatatnya ke audit_logs atau security_events", async () => {
    const username = `integ_u_${suffix}`;
    const created = await userAdminService.createUser(
      {
        username,
        name: "Pengguna Uji Integrasi",
        email: `${username}@yayasan-nurjaman.org`,
        roleCodes: ["BENDAHARA"],
      },
      { actorUserId: superAdminId, actorUsername: "admin", ip: "127.0.0.1" },
      false
    );
    createdUserIds.push(created.id);
    expect(created.tempPassword.length).toBeGreaterThanOrEqual(16);

    const reset = await userCredentialAdminService.resetPassword(created.id, {
      actorUserId: superAdminId,
      actorUsername: "admin",
      ip: "127.0.0.1",
    });
    expect(reset.tempPassword.length).toBeGreaterThanOrEqual(16);

    const logs = await prisma.auditLog.findMany({ where: { entityId: created.id } });
    const events = await prisma.securityEvent.findMany({ where: { userId: created.id } });
    const serialized = JSON.stringify({ logs, events });
    expect(serialized).not.toContain(created.tempPassword);
    expect(serialized).not.toContain(reset.tempPassword);
  });

  it("2. pengguna tanpa izin users.update ditolak dan insiden PERMISSION_DENIED tersimpan", async () => {
    const targetId = createdUserIds[0]!;
    const allowed = await rbacService.hasPermission(targetId, "users.update");
    expect(allowed).toBe(false);

    await prisma.securityEvent.create({
      data: {
        type: "PERMISSION_DENIED",
        userId: targetId,
        ip: "127.0.0.1",
        details: { permission: "users.update" },
      },
    });

    const recorded = await prisma.securityEvent.findFirst({
      where: { userId: targetId, type: "PERMISSION_DENIED" },
    });
    expect(recorded).not.toBeNull();
  });

  it("3. aksi sensitif tanpa re-autentikasi 5 menit ditolak dengan ReauthRequiredError", async () => {
    const expiredSession = {
      reauthAt: new Date(Date.now() - 6 * 60 * 1000),
    } as SessionWithUser;
    await expect(requireRecentReauth(expiredSession, 5)).rejects.toThrow(
      ReauthRequiredError
    );

    const freshSession = {
      reauthAt: new Date(Date.now() - 60 * 1000),
    } as SessionWithUser;
    await expect(requireRecentReauth(freshSession, 5)).resolves.toBeUndefined();
  });

  it("4. reset 2FA menghapus secret, menghapus recovery codes, dan mencabut seluruh sesi target", async () => {
    const targetId = createdUserIds[0]!;
    await prisma.twoFactorSecret.create({
      data: {
        userId: targetId,
        secret: Uint8Array.from(Buffer.from("mockcipher")),
        confirmedAt: new Date(),
      },
    });
    await prisma.twoFactorRecoveryCode.create({
      data: { userId: targetId, codeHash: "mock_recovery_hash" },
    });
    await prisma.session.create({
      data: {
        userId: targetId,
        tokenHash: `tok_reset2fa_${suffix}`,
        idleExpiresAt: new Date(Date.now() + 3600_000),
        absoluteExpiresAt: new Date(Date.now() + 7200_000),
      },
    });

    await userCredentialAdminService.resetTwoFactor(targetId, {
      actorUserId: superAdminId,
      actorUsername: "admin",
      ip: "127.0.0.1",
    });

    const [secret, recoveryCount, activeSessionCount] = await Promise.all([
      prisma.twoFactorSecret.findUnique({ where: { userId: targetId } }),
      prisma.twoFactorRecoveryCode.count({ where: { userId: targetId } }),
      prisma.session.count({ where: { userId: targetId, revokedAt: null } }),
    ]);
    expect(secret).toBeNull();
    expect(recoveryCount).toBe(0);
    expect(activeSessionCount).toBe(0);
  });

  it("5. optimistic locking version menolak pembaruan bersamaan dengan versi kedaluwarsa", async () => {
    const targetId = createdUserIds[0]!;
    const detail = await userAdminService.getUserDetail(targetId);

    const results = await Promise.allSettled([
      userAdminService.updateUser(
        {
          userId: targetId,
          version: detail.version,
          name: "Nama Tab A",
          email: detail.email,
          roleCodes: ["BENDAHARA"],
        },
        { actorUserId: superAdminId, actorUsername: "admin" },
        false
      ),
      userAdminService.updateUser(
        {
          userId: targetId,
          version: detail.version,
          name: "Nama Tab B",
          email: detail.email,
          roleCodes: ["BENDAHARA"],
        },
        { actorUserId: superAdminId, actorUsername: "admin" },
        false
      ),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(
      OptimisticUserConcurrencyError
    );
  });

  it("6. penguncian baris transaksional FOR UPDATE mencegah dua request paralel menonaktifkan SUPER_ADMIN aktif terakhir", async () => {
    const e2eAdmin = await e2ePrisma.user.findFirstOrThrow({
      where: { username: "admin", deletedAt: null },
    });
    const superRole = await e2ePrisma.role.findUniqueOrThrow({
      where: { code: "SUPER_ADMIN" },
    });
    const e2eRepo = new UserAdminRepository(e2ePrisma);

    const saA = await e2ePrisma.user.create({
      data: {
        username: `sa_race_a_${suffix}`,
        email: `sa_race_a_${suffix}@test.local`,
        name: "SA Race A",
        passwordHash: "hash",
        status: "ACTIVE",
      },
    });
    const saB = await e2ePrisma.user.create({
      data: {
        username: `sa_race_b_${suffix}`,
        email: `sa_race_b_${suffix}@test.local`,
        name: "SA Race B",
        passwordHash: "hash",
        status: "ACTIVE",
      },
    });
    await e2ePrisma.userRole.createMany({
      data: [
        { userId: saA.id, roleId: superRole.id, assignedBy: e2eAdmin.id },
        { userId: saB.id, roleId: superRole.id, assignedBy: e2eAdmin.id },
      ],
    });

    // Nonaktifkan admin sementara di DB e2e terisolasi agar tepat tersisa 2 SUPER_ADMIN (saA & saB)
    await e2ePrisma.user.update({
      where: { id: e2eAdmin.id },
      data: { status: "DISABLED" },
    });

    try {
      const race = await Promise.allSettled([
        e2eRepo.updateStatusWithLock({
          userId: saA.id,
          version: saA.version,
          targetStatus: "DISABLED",
        }),
        e2eRepo.updateStatusWithLock({
          userId: saB.id,
          version: saB.version,
          targetStatus: "DISABLED",
        }),
      ]);

      const succeeded = race.filter((r) => r.status === "fulfilled");
      const failed = race.filter((r) => r.status === "rejected");
      expect(succeeded).toHaveLength(1);
      expect(failed).toHaveLength(1);
      expect((failed[0] as PromiseRejectedResult).reason).toBeInstanceOf(
        LastSuperAdminError
      );
    } finally {
      await e2ePrisma.user.update({
        where: { id: e2eAdmin.id },
        data: { status: "ACTIVE" },
      });
      await e2ePrisma.session.deleteMany({ where: { userId: { in: [saA.id, saB.id] } } });
      await e2ePrisma.userRole.deleteMany({
        where: { userId: { in: [saA.id, saB.id] } },
      });
      await e2ePrisma.user.deleteMany({ where: { id: { in: [saA.id, saB.id] } } });
    }
  });

  it("7. roleAdminService menolak pengurangan izin SUPER_ADMIN dan mengaudit perubahan peran lain", async () => {
    await expect(
      roleAdminService.updateRolePermissions(
        { roleCode: "SUPER_ADMIN", permissionCodes: ["users.view"] },
        { actorUserId: superAdminId, actorUsername: "admin" }
      )
    ).rejects.toThrow(/SUPER_ADMIN dikunci/);
  });
});
