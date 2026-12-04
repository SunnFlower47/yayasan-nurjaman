"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import {
  createUserSchema,
  linkUserMemberSchema,
  toggleUserStatusSchema,
  updateUserSchema,
  type CreateUserInput,
  type LinkUserMemberInput,
  type ToggleUserStatusInput,
  type UpdateUserInput,
} from "../schemas/user-schemas";
import {
  checkSuperAdminAssignmentPermission,
  guardUserManagementAction,
} from "../lib/action-guard";
import { toActionErrorResult } from "../lib/action-error";
import { userAdminService } from "../services/user-admin.service";
import { userCredentialAdminService } from "../services/user-credential-admin.service";
import type { UserMutationResult } from "../types";

export async function createUserAction(
  input: CreateUserInput
): Promise<UserMutationResult<{ id: string; username: string; tempPassword: string }>> {
  const guard = await guardUserManagementAction(await headers(), "users.create", 5);
  if (!guard.ok)
    return { success: false, error: guard.error, requiresReauth: guard.requiresReauth };

  const parsed = createUserSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Input pengguna tidak valid.",
    };
  }

  try {
    const canSuper = parsed.data.roleCodes.includes("SUPER_ADMIN")
      ? await checkSuperAdminAssignmentPermission(guard.actor)
      : false;
    const data = await userAdminService.createUser(parsed.data, guard.actor, canSuper);
    revalidatePath("/admin/pengguna");
    return { success: true, data };
  } catch (err: unknown) {
    return toActionErrorResult(err, "Gagal membuat akun pengguna.");
  }
}

export async function updateUserAction(
  input: UpdateUserInput
): Promise<UserMutationResult> {
  const guard = await guardUserManagementAction(await headers(), "users.update", 5);
  if (!guard.ok)
    return { success: false, error: guard.error, requiresReauth: guard.requiresReauth };

  const parsed = updateUserSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Input pembaruan tidak valid.",
    };
  }

  try {
    const canSuper = await checkSuperAdminAssignmentPermission(guard.actor);
    await userAdminService.updateUser(parsed.data, guard.actor, canSuper);
    revalidatePath("/admin/pengguna");
    revalidatePath(`/admin/pengguna/${parsed.data.userId}`);
    return { success: true };
  } catch (err: unknown) {
    return toActionErrorResult(err, "Gagal memperbarui data pengguna.");
  }
}

export async function toggleUserStatusAction(
  input: ToggleUserStatusInput
): Promise<UserMutationResult<{ sessionsRevoked: number }>> {
  const guard = await guardUserManagementAction(await headers(), "users.disable", 5);
  if (!guard.ok)
    return { success: false, error: guard.error, requiresReauth: guard.requiresReauth };

  const parsed = toggleUserStatusSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Input status tidak valid.",
    };
  }

  try {
    const data = await userAdminService.toggleStatus(parsed.data, guard.actor);
    revalidatePath("/admin/pengguna");
    revalidatePath(`/admin/pengguna/${parsed.data.userId}`);
    return { success: true, data };
  } catch (err: unknown) {
    return toActionErrorResult(err, "Gagal mengubah status akun pengguna.");
  }
}

export async function updateUserMemberLinkAction(
  input: LinkUserMemberInput
): Promise<UserMutationResult> {
  const guard = await guardUserManagementAction(await headers(), "users.update", 5);
  if (!guard.ok)
    return { success: false, error: guard.error, requiresReauth: guard.requiresReauth };

  const parsed = linkUserMemberSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Data penautan anggota tidak valid.",
    };
  }

  try {
    await userCredentialAdminService.updateMemberLink(parsed.data, guard.actor);
    revalidatePath(`/admin/pengguna/${parsed.data.userId}`);
    revalidatePath("/admin/anggota");
    return { success: true };
  } catch (err: unknown) {
    return toActionErrorResult(err, "Gagal memperbarui tautan data anggota.");
  }
}
