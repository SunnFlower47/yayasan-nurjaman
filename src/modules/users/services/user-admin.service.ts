import { passwordService, securityEventRepository, sessionService } from "@/modules/auth";
import { writeAudit } from "@/modules/audit";
import { ConflictError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { generateTemporaryPassword } from "../lib/temp-password";
import { userAdminReadRepository } from "../repositories/user-admin-read.repository";
import { userAdminRepository } from "../repositories/user-admin.repository";
import type {
  PaginatedUsersResult,
  UserActorContext,
  UserDetailRecord,
  UserListQuery,
} from "../types";
import type {
  CreateUserInput,
  ToggleUserStatusInput,
  UpdateUserInput,
} from "../schemas/user-schemas";
import {
  ensureNotSelfMutation,
  haveSameStringSet,
  isSuperAdminRoleModified,
} from "./user-security-guards";

export class UserAdminService {
  async listUsers(query: UserListQuery): Promise<PaginatedUsersResult> {
    return userAdminReadRepository.listUsers(query);
  }

  async getUserDetail(userId: string): Promise<UserDetailRecord> {
    const user = await userAdminReadRepository.findDetailById(userId);
    if (!user) throw new NotFoundError("Akun pengguna tidak ditemukan.");
    const activeSessions = await sessionService.listActiveUserSessions(userId);
    return { ...user, activeSessions };
  }

  async listAvailableMembers(currentMemberId: string | null) {
    return userAdminReadRepository.listAvailableMembers(currentMemberId);
  }

  async createUser(
    input: CreateUserInput,
    actor: UserActorContext,
    canManageSuperAdmin: boolean
  ): Promise<{ id: string; username: string; tempPassword: string }> {
    if (input.roleCodes.includes("SUPER_ADMIN") && !canManageSuperAdmin) {
      throw new ForbiddenError(
        "Anda memerlukan izin 'users.manage_super_admin' untuk menetapkan peran Super Admin."
      );
    }

    const conflict = await userAdminReadRepository.findConflictingCredentials(
      input.username,
      input.email
    );
    if (conflict) {
      throw new ConflictError("Username atau email sudah digunakan oleh akun lain.");
    }

    const tempPassword = generateTemporaryPassword({
      username: input.username,
      email: input.email,
    });
    const passwordHash = await passwordService.hash(tempPassword);
    const created = await userAdminRepository.createWithRoles({
      username: input.username,
      name: input.name,
      email: input.email,
      passwordHash,
      roleCodes: input.roleCodes,
      assignedBy: actor.actorUserId,
    });

    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "users.create",
      entityType: "users",
      entityId: created.id,
      after: {
        username: input.username,
        name: input.name,
        email: input.email,
        roleCodes: input.roleCodes,
        mustChangePassword: true,
      },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });
    await securityEventRepository.record("ROLE_CHANGED", {
      userId: created.id,
      ip: actor.ip,
      userAgent: actor.userAgent,
      details: {
        action: "INITIAL_ROLE_ASSIGNMENT",
        actorUserId: actor.actorUserId,
        roles: input.roleCodes,
      },
    });
    return { id: created.id, username: input.username, tempPassword };
  }

  async updateUser(
    input: UpdateUserInput,
    actor: UserActorContext,
    canManageSuperAdmin: boolean
  ): Promise<void> {
    const existing = await userAdminReadRepository.findDetailById(input.userId);
    if (!existing) throw new NotFoundError("Akun pengguna tidak ditemukan.");

    const beforeRoles = existing.roles.map((r) => r.code);
    const rolesChanged = !haveSameStringSet(beforeRoles, input.roleCodes);

    if (rolesChanged) {
      ensureNotSelfMutation(actor.actorUserId, input.userId, "mengubah peran");
    }
    if (isSuperAdminRoleModified(beforeRoles, input.roleCodes) && !canManageSuperAdmin) {
      throw new ForbiddenError(
        "Anda memerlukan izin 'users.manage_super_admin' untuk memberikan atau mencabut peran Super Admin."
      );
    }

    const emailConflict = await userAdminReadRepository.findConflictingCredentials(
      null,
      input.email,
      input.userId
    );
    if (emailConflict) {
      throw new ConflictError("Alamat email sudah digunakan oleh akun lain.");
    }

    await userAdminRepository.updateUserWithRoles({
      userId: input.userId,
      version: input.version,
      name: input.name,
      email: input.email,
      roleCodes: input.roleCodes,
      assignedBy: actor.actorUserId,
    });

    await writeAudit({
      actorUserId: actor.actorUserId,
      action: "users.update",
      entityType: "users",
      entityId: input.userId,
      before: { name: existing.name, email: existing.email, roleCodes: beforeRoles },
      after: { name: input.name, email: input.email, roleCodes: input.roleCodes },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });

    if (rolesChanged) {
      await securityEventRepository.record("ROLE_CHANGED", {
        userId: input.userId,
        ip: actor.ip,
        userAgent: actor.userAgent,
        details: {
          actorUserId: actor.actorUserId,
          beforeRoles,
          afterRoles: input.roleCodes,
        },
      });
    }
  }

  async toggleStatus(
    input: ToggleUserStatusInput,
    actor: UserActorContext
  ): Promise<{ sessionsRevoked: number }> {
    if (input.targetStatus === "DISABLED") {
      ensureNotSelfMutation(actor.actorUserId, input.userId, "menonaktifkan akun");
    }
    const existing = await userAdminReadRepository.findDetailById(input.userId);
    if (!existing) throw new NotFoundError("Akun pengguna tidak ditemukan.");

    const result = await userAdminRepository.updateStatusWithLock({
      userId: input.userId,
      version: input.version,
      targetStatus: input.targetStatus,
    });

    await writeAudit({
      actorUserId: actor.actorUserId,
      action: input.targetStatus === "DISABLED" ? "users.disable" : "users.enable",
      entityType: "users",
      entityId: input.userId,
      before: { status: existing.status },
      after: { status: input.targetStatus, sessionsRevoked: result.sessionsRevoked },
      ip: actor.ip,
      userAgent: actor.userAgent,
      requestId: actor.requestId,
    });

    if (input.targetStatus === "DISABLED" && result.sessionsRevoked > 0) {
      await securityEventRepository.record("SESSION_REVOKED", {
        userId: input.userId,
        ip: actor.ip,
        userAgent: actor.userAgent,
        details: {
          reason: "ACCOUNT_DISABLED",
          actorUserId: actor.actorUserId,
          count: result.sessionsRevoked,
        },
      });
    }
    return result;
  }
}

export const userAdminService = new UserAdminService();
