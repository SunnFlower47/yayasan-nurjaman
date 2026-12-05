import { db } from "@/lib/db";
import type { Prisma, PrismaClient } from "@prisma/client";

export class OptimisticUserConcurrencyError extends Error {
  constructor(
    message = "Data pengguna telah diubah oleh pengurus lain. Muat ulang halaman sebelum menyimpan."
  ) {
    super(message);
    this.name = "OptimisticUserConcurrencyError";
  }
}

export class LastSuperAdminError extends Error {
  constructor(
    message = "Sistem wajib memiliki minimal satu akun Super Admin yang aktif."
  ) {
    super(message);
    this.name = "LastSuperAdminError";
  }
}

async function lockAndCountRemainingSuperAdmins(
  tx: Prisma.TransactionClient,
  excludeUserId: string
): Promise<number> {
  // Kunci baris peran SUPER_ADMIN untuk menserialisasi mutasi paralel
  await tx.$queryRaw`SELECT id FROM roles WHERE code = 'SUPER_ADMIN' FOR UPDATE`;
  return tx.user.count({
    where: {
      id: { not: excludeUserId },
      status: "ACTIVE",
      deletedAt: null,
      userRoles: { some: { role: { code: "SUPER_ADMIN" } } },
    },
  });
}

async function resolveRoleIds(
  tx: Prisma.TransactionClient,
  roleCodes: string[]
): Promise<{ id: string; code: string }[]> {
  const uniqueCodes = Array.from(new Set(roleCodes));
  const roles = await tx.role.findMany({
    where: { code: { in: uniqueCodes } },
    select: { id: true, code: true },
  });
  if (roles.length !== uniqueCodes.length) {
    throw new Error("Sebagian peran yang dipilih tidak ditemukan di sistem.");
  }
  return roles;
}

export class UserAdminRepository {
  constructor(private readonly client: PrismaClient = db) {}

  async createWithRoles(params: {
    username: string;
    name: string;
    email: string;
    passwordHash: string;
    roleCodes: string[];
    assignedBy: string;
  }): Promise<{ id: string }> {
    return this.client.$transaction(async (tx) => {
      const roles = await resolveRoleIds(tx, params.roleCodes);
      const created = await tx.user.create({
        data: {
          username: params.username,
          name: params.name,
          email: params.email,
          passwordHash: params.passwordHash,
          status: "ACTIVE",
          mustChangePassword: true,
        },
        select: { id: true },
      });

      await tx.userRole.createMany({
        data: roles.map((r) => ({
          userId: created.id,
          roleId: r.id,
          assignedBy: params.assignedBy,
        })),
      });
      return created;
    });
  }

  async updateUserWithRoles(params: {
    userId: string;
    version: number;
    name: string;
    email: string;
    roleCodes: string[];
    assignedBy: string;
  }): Promise<{ previousRoles: string[] }> {
    return this.client.$transaction(
      async (tx) => {
        const existing = await tx.user.findFirst({
          where: { id: params.userId, deletedAt: null },
          select: {
            id: true,
            status: true,
            userRoles: { select: { role: { select: { code: true } } } },
          },
        });
        if (!existing) throw new Error("Akun pengguna tidak ditemukan.");

        const previousRoles = existing.userRoles.map((ur) => ur.role.code);
        const losingSuperAdmin =
          previousRoles.includes("SUPER_ADMIN") &&
          !params.roleCodes.includes("SUPER_ADMIN");
        if (losingSuperAdmin && existing.status === "ACTIVE") {
          const others = await lockAndCountRemainingSuperAdmins(tx, params.userId);
          if (others < 1) throw new LastSuperAdminError();
        }

        const roles = await resolveRoleIds(tx, params.roleCodes);
        const updated = await tx.user.updateMany({
          where: { id: params.userId, version: params.version, deletedAt: null },
          data: { name: params.name, email: params.email, version: { increment: 1 } },
        });
        if (updated.count === 0) throw new OptimisticUserConcurrencyError();

        await tx.userRole.deleteMany({ where: { userId: params.userId } });
        await tx.userRole.createMany({
          data: roles.map((r) => ({
            userId: params.userId,
            roleId: r.id,
            assignedBy: params.assignedBy,
          })),
        });
        return { previousRoles };
      },
      { maxWait: 10000, timeout: 10000 }
    );
  }

  async updateStatusWithLock(params: {
    userId: string;
    version: number;
    targetStatus: "ACTIVE" | "DISABLED";
  }): Promise<{ sessionsRevoked: number }> {
    return this.client.$transaction(
      async (tx) => {
        if (params.targetStatus === "DISABLED") {
          const hasSuperAdmin = await tx.userRole.findFirst({
            where: { userId: params.userId, role: { code: "SUPER_ADMIN" } },
            select: { roleId: true },
          });
          if (hasSuperAdmin) {
            const others = await lockAndCountRemainingSuperAdmins(tx, params.userId);
            if (others < 1) throw new LastSuperAdminError();
          }
        }

        const updated = await tx.user.updateMany({
          where: { id: params.userId, version: params.version, deletedAt: null },
          data: { status: params.targetStatus, version: { increment: 1 } },
        });
        if (updated.count === 0) throw new OptimisticUserConcurrencyError();

        if (params.targetStatus !== "DISABLED") return { sessionsRevoked: 0 };

        const revoked = await tx.session.updateMany({
          where: { userId: params.userId, revokedAt: null },
          data: { revokedAt: new Date(), revokedReason: "ACCOUNT_DISABLED" },
        });
        return { sessionsRevoked: revoked.count };
      },
      { maxWait: 10000, timeout: 10000 }
    );
  }

  async resetPasswordAndRevoke(
    userId: string,
    passwordHash: string
  ): Promise<{ sessionsRevoked: number }> {
    return this.client.$transaction(async (tx) => {
      const updated = await tx.user.updateMany({
        where: { id: userId, deletedAt: null },
        data: {
          passwordHash,
          mustChangePassword: true,
          passwordChangedAt: new Date(),
          version: { increment: 1 },
        },
      });
      if (updated.count === 0) throw new Error("Akun pengguna tidak ditemukan.");

      const revoked = await tx.session.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date(), revokedReason: "PASSWORD_RESET_BY_ADMIN" },
      });
      return { sessionsRevoked: revoked.count };
    });
  }

  async updateMemberLink(params: {
    userId: string;
    version: number;
    memberId: string | null;
  }): Promise<void> {
    await this.client.$transaction(async (tx) => {
      if (params.memberId) {
        const member = await tx.member.findFirst({
          where: { id: params.memberId, deletedAt: null },
          select: { id: true, linkedUser: { select: { id: true } } },
        });
        if (!member) throw new Error("Data anggota tidak ditemukan.");
        if (member.linkedUser && member.linkedUser.id !== params.userId) {
          throw new Error("Anggota ini sudah tertaut ke akun pengguna lain.");
        }
      }

      const updated = await tx.user.updateMany({
        where: { id: params.userId, version: params.version, deletedAt: null },
        data: { memberId: params.memberId, version: { increment: 1 } },
      });
      if (updated.count === 0) throw new OptimisticUserConcurrencyError();
    });
  }
}

export const userAdminRepository = new UserAdminRepository();
