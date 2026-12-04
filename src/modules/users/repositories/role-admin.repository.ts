import { db } from "@/lib/db";
import type { PermissionCatalogItem, RoleMatrixItem } from "../types";

export class RoleAdminRepository {
  async listAllPermissions(): Promise<PermissionCatalogItem[]> {
    return db.permission.findMany({
      orderBy: [{ module: "asc" }, { code: "asc" }],
      select: {
        id: true,
        code: true,
        module: true,
        action: true,
        description: true,
      },
    });
  }

  async listRolesWithMatrix(): Promise<RoleMatrixItem[]> {
    const roles = await db.role.findMany({
      orderBy: [{ isSystem: "desc" }, { code: "asc" }],
      include: {
        rolePermissions: {
          select: { permission: { select: { code: true } } },
        },
        _count: {
          select: { userRoles: true },
        },
      },
    });

    return roles.map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      description: r.description,
      isSystem: r.isSystem,
      permissionCodes: r.rolePermissions.map((rp) => rp.permission.code).sort(),
      userCount: r._count.userRoles,
    }));
  }

  async findRoleByCode(code: string): Promise<RoleMatrixItem | null> {
    const role = await db.role.findUnique({
      where: { code },
      include: {
        rolePermissions: { select: { permission: { select: { code: true } } } },
        _count: { select: { userRoles: true } },
      },
    });
    if (!role) return null;

    return {
      id: role.id,
      code: role.code,
      name: role.name,
      description: role.description,
      isSystem: role.isSystem,
      permissionCodes: role.rolePermissions.map((rp) => rp.permission.code).sort(),
      userCount: role._count.userRoles,
    };
  }

  async replaceRolePermissions(
    roleId: string,
    permissionCodes: string[]
  ): Promise<string[]> {
    return db.$transaction(async (tx) => {
      const uniqueCodes = Array.from(new Set(permissionCodes));
      const perms = await tx.permission.findMany({
        where: { code: { in: uniqueCodes } },
        select: { id: true, code: true },
      });
      if (perms.length !== uniqueCodes.length) {
        throw new Error("Terdapat kode izin yang tidak terdaftar dalam sistem.");
      }

      await tx.rolePermission.deleteMany({ where: { roleId } });
      if (perms.length > 0) {
        await tx.rolePermission.createMany({
          data: perms.map((p) => ({ roleId, permissionId: p.id })),
        });
      }

      return perms.map((p) => p.code).sort();
    });
  }
}

export const roleAdminRepository = new RoleAdminRepository();
