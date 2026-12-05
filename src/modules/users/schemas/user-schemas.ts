import { z } from "zod";

const usernameField = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username minimal 3 karakter.")
  .max(32, "Username maksimal 32 karakter.")
  .regex(
    /^[a-z0-9._-]{3,32}$/,
    "Username hanya boleh berisi huruf kecil, angka, titik, garis bawah, atau tanda hubung."
  );

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .email("Format alamat email tidak valid.")
  .max(254, "Alamat email maksimal 254 karakter.");

const nameField = z
  .string()
  .trim()
  .min(2, "Nama lengkap minimal 2 karakter.")
  .max(120, "Nama lengkap maksimal 120 karakter.");

const roleCodesField = z
  .array(z.string().trim().min(1).max(64))
  .min(1, "Pengguna wajib memiliki minimal 1 peran.")
  .max(10, "Maksimal 10 peran dapat dipilih sekaligus.");

export const userQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.enum(["ALL", "ACTIVE", "DISABLED"]).optional().default("ALL"),
  roleCode: z.string().trim().max(64).optional(),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  pageSize: z.coerce.number().int().min(5).max(50).optional().default(15),
});

export const createUserSchema = z.object({
  username: usernameField,
  name: nameField,
  email: emailField,
  roleCodes: roleCodesField,
});

export const updateUserSchema = z.object({
  userId: z.string().uuid("ID pengguna tidak valid.").max(36),
  version: z.number().int().min(1).max(1_000_000),
  name: nameField,
  email: emailField,
  roleCodes: roleCodesField,
});

export const toggleUserStatusSchema = z.object({
  userId: z.string().uuid("ID pengguna tidak valid.").max(36),
  version: z.number().int().min(1).max(1_000_000),
  targetStatus: z.enum(["ACTIVE", "DISABLED"]),
});

export const userTargetSchema = z.object({
  userId: z.string().uuid("ID pengguna tidak valid.").max(36),
});

export const revokeSingleSessionSchema = z.object({
  userId: z.string().uuid("ID pengguna tidak valid.").max(36),
  sessionId: z.string().uuid("ID sesi tidak valid.").max(36),
});

export const updateRolePermissionsSchema = z.object({
  roleCode: z.string().trim().min(1).max(64),
  permissionCodes: z
    .array(z.string().trim().min(1).max(100))
    .max(200, "Daftar izin melebihi batas maksimum."),
});

export const linkUserMemberSchema = z.object({
  userId: z.string().uuid("ID pengguna tidak valid.").max(36),
  version: z.number().int().min(1).max(1_000_000),
  memberId: z.string().uuid("ID anggota tidak valid.").max(36).nullable(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ToggleUserStatusInput = z.infer<typeof toggleUserStatusSchema>;
export type UpdateRolePermissionsInput = z.infer<typeof updateRolePermissionsSchema>;
export type LinkUserMemberInput = z.infer<typeof linkUserMemberSchema>;
