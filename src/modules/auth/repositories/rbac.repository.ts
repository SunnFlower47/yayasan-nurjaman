/**
 * src/modules/auth/repositories/rbac.repository.ts
 * Akses basis data untuk peran (Role) dan izin (Permission) pengguna.
 * Seluruh izin dievaluasi murni dari basis data tanpa bypass hardcode.
 */

import { db } from "@/lib/db";

export interface UserRoleRecord {
  id: string;
  code: string;
  name: string;
  isSystem: boolean;
}

export class RbacRepository {
  async getUserRoles(userId: string): Promise<UserRoleRecord[]> {
    return db.$queryRaw<UserRoleRecord[]>`
      SELECT r.id, r.code, r.name, r.is_system AS "isSystem"
      FROM "public"."user_roles" ur
      INNER JOIN "public"."roles" r ON r.id = ur.role_id
      WHERE ur.user_id = ${userId}::uuid
    `;
  }

  async getUserPermissionCodes(userId: string): Promise<string[]> {
    const rows = await db.$queryRaw<Array<{ code: string }>>`
      SELECT DISTINCT p.code
      FROM "public"."user_roles" ur
      INNER JOIN "public"."role_permissions" rp ON rp.role_id = ur.role_id
      INNER JOIN "public"."permissions" p ON p.id = rp.permission_id
      WHERE ur.user_id = ${userId}::uuid
    `;

    return rows.map((r) => r.code);
  }

  async assignRole(
    userId: string,
    roleCode: string,
    assignedBy: string
  ): Promise<boolean> {
    const role = await db.role.findUnique({ where: { code: roleCode } });
    if (!role) return false;

    await db.userRole.upsert({
      where: {
        userId_roleId: {
          userId,
          roleId: role.id,
        },
      },
      update: {},
      create: {
        userId,
        roleId: role.id,
        assignedBy,
      },
    });
    return true;
  }

  async removeRole(userId: string, roleCode: string): Promise<boolean> {
    const role = await db.role.findUnique({ where: { code: roleCode } });
    if (!role) return false;

    await db.userRole.deleteMany({
      where: {
        userId,
        roleId: role.id,
      },
    });
    return true;
  }
}

export const rbacRepository = new RbacRepository();
