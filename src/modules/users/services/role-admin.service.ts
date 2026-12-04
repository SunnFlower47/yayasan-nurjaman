import { securityEventRepository } from "@/modules/auth";
import { writeAudit } from "@/modules/audit";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import { roleAdminRepository } from "../repositories/role-admin.repository";
import type { UpdateRolePermissionsInput } from "../schemas/user-schemas";
import type { PermissionCatalogItem, RoleMatrixItem, UserActorContext } from "../types";

export class RoleAdminService {
  async getRoleMatrix(): Promise<{
    roles: RoleMatrixItem[];
    permissions: PermissionCatalogItem[];
  }> {
    const [roles, permissions] = await Promise.all([
      roleAdminRepository.listRolesWithMatrix(),
      roleAdminRepository.listAllPermissions(),
    ]);
    return { roles, permissions };
  }

  async updateRolePermissions(
    input: UpdateRolePermissionsInput,
    actor: UserActorContext
  ): Promise<string[]> {
    if (input.roleCode === "SUPER_ADMIN") {
      throw new ForbiddenError(
        "Izin peran SUPER_ADMIN dikunci penuh demi integritas sistem dan tidak dapat diubah."
      );
    }

    const existing = await roleAdminRepository.findRoleByCode(input.roleCode);
    if (!existing) {
      throw new NotFoundError("Peran yang dimaksud tidak ditemukan.");
    }

    const updatedCodes = await roleAdminRepository.replaceRolePermissions(
      existing.id,
      input.permissionCodes
    );

    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "roles.update",
      entityType: "roles",
      entityId: existing.id,
      before: { code: existing.code, permissionCodes: existing.permissionCodes },
      after: { code: existing.code, permissionCodes: updatedCodes },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });

    await securityEventRepository.record("ROLE_CHANGED", {
      userId: actor.actorUserId,
      ip: actor.ip,
      userAgent: actor.userAgent,
      details: {
        targetRole: existing.code,
        beforeCount: existing.permissionCodes.length,
        afterCount: updatedCodes.length,
      },
    });

    return updatedCodes;
  }
}

export const roleAdminService = new RoleAdminService();
