"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import {
  updateRolePermissionsSchema,
  type UpdateRolePermissionsInput,
} from "../schemas/user-schemas";
import { guardUserManagementAction } from "../lib/action-guard";
import { toActionErrorResult } from "../lib/action-error";
import { roleAdminService } from "../services/role-admin.service";
import type { UserMutationResult } from "../types";

export async function updateRolePermissionsAction(
  input: UpdateRolePermissionsInput
): Promise<UserMutationResult<{ permissionCodes: string[] }>> {
  const guard = await guardUserManagementAction(await headers(), "roles.update", 5);
  if (!guard.ok) {
    return {
      success: false,
      error: guard.error,
      requiresReauth: guard.requiresReauth,
    };
  }

  const parsed = updateRolePermissionsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Daftar izin peran tidak valid.",
    };
  }

  try {
    const permissionCodes = await roleAdminService.updateRolePermissions(
      parsed.data,
      guard.actor
    );
    revalidatePath("/admin/peran");
    return { success: true, data: { permissionCodes } };
  } catch (err: unknown) {
    return toActionErrorResult(err, "Gagal memperbarui izin peran.");
  }
}
