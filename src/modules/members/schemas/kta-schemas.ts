import { z } from "zod";

const optionalDateStr = z
  .string()
  .trim()
  .max(20)
  .nullable()
  .optional()
  .refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), "Format tanggal harus YYYY-MM-DD.")
  .transform((v) => (v && v.length > 0 ? v : null));

export const memberAssetTargetSchema = z.enum(["PHOTO", "KTA_SCAN"]);

export const uploadMemberAssetMetaSchema = z.object({
  memberId: z.string().uuid("ID anggota tidak valid.").max(36),
  version: z.coerce.number().int().min(1).max(1_000_000),
  target: memberAssetTargetSchema,
});

export const removeMemberAssetSchema = z.object({
  memberId: z.string().uuid("ID anggota tidak valid.").max(36),
  version: z.number().int().min(1).max(1_000_000),
  target: memberAssetTargetSchema,
});

export const updateMemberKtaSchema = z
  .object({
    memberId: z.string().uuid("ID anggota tidak valid.").max(36),
    version: z.number().int().min(1).max(1_000_000),
    ktaStatus: z.enum(["NOT_ISSUED", "IN_PROCESS", "READY_PICKUP", "ISSUED"]),
    ktaNo: z
      .string()
      .trim()
      .max(40, "Nomor KTA maksimal 40 karakter.")
      .nullable()
      .optional()
      .transform((v) => (v && v.length > 0 ? v : null)),
    ktaIssuedOn: optionalDateStr,
  })
  .refine(
    (data) => data.ktaStatus !== "ISSUED" || Boolean(data.ktaIssuedOn),
    "Tanggal terbit KTA wajib diisi saat status KTA Terbit."
  );

export type MemberAssetTarget = z.infer<typeof memberAssetTargetSchema>;
export type UpdateMemberKtaInput = z.input<typeof updateMemberKtaSchema>;
