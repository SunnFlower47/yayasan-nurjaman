import { z } from "zod";

const optionalText = (maxLen: number) =>
  z
    .string()
    .trim()
    .max(maxLen, `Maksimal ${maxLen} karakter.`)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null));

const optionalDateStr = z
  .string()
  .trim()
  .max(20)
  .optional()
  .refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), "Format tanggal harus YYYY-MM-DD.")
  .transform((v) => (v && v.length > 0 ? v : null));

const requiredDateStr = z
  .string()
  .trim()
  .max(20)
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal wajib berformat YYYY-MM-DD.");

const optionalNikStr = z
  .string()
  .trim()
  .max(24, "Input NIK terlalu panjang.")
  .optional()
  .transform((v) => (v && v.length > 0 ? v.replace(/[\s-]/g, "") : null))
  .refine(
    (v) => v === null || /^\d{16}$/.test(v),
    "NIK opsional wajib tepat 16 digit angka."
  );

const optionalKtaNoStr = z
  .string()
  .trim()
  .max(40, "Nomor KTA maksimal 40 karakter.")
  .nullable()
  .optional()
  .transform((v) => (v && v.length > 0 ? v : null));

const optionalUuidStr = z
  .string()
  .trim()
  .max(36)
  .nullable()
  .optional()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine(
    (v) => v === null || z.string().uuid().safeParse(v).success,
    "Pilihan jabatan tidak valid."
  );

export const memberQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.enum(["ALL", "ACTIVE", "INACTIVE", "RESIGNED"]).optional().default("ALL"),
  positionId: z.string().trim().max(36).optional(),
  ktaStatus: z
    .enum(["ALL", "NOT_ISSUED", "IN_PROCESS", "READY_PICKUP", "ISSUED"])
    .optional()
    .default("ALL"),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  pageSize: z.coerce.number().int().min(5).max(50).optional().default(15),
});

const memberProfileBaseSchema = z.object({
  fullName: z.string().trim().min(2, "Nama lengkap minimal 2 karakter.").max(150),
  gender: z.enum(["L", "P"]).nullable().optional(),
  birthPlace: optionalText(120),
  birthDate: optionalDateStr,
  nik: optionalNikStr,
  address: optionalText(500),
  phone: optionalText(32),
  email: z
    .string()
    .trim()
    .max(254)
    .optional()
    .transform((v) => (v && v.length > 0 ? v.toLowerCase() : null))
    .refine(
      (v) => v === null || z.string().email().safeParse(v).success,
      "Format alamat email tidak valid."
    ),
  joinedOn: requiredDateStr,
  showPublic: z.boolean().optional().default(false),
  notes: optionalText(1000),
});

export const createMemberSchema = memberProfileBaseSchema.extend({
  positionId: optionalUuidStr,
  decreeRef: optionalText(120),
  ktaNo: optionalKtaNoStr,
});

export const updateMemberSchema = memberProfileBaseSchema
  .extend({
    memberId: z.string().uuid("ID anggota tidak valid.").max(36),
    version: z.number().int().min(1).max(1_000_000),
    nikMode: z.enum(["KEEP", "SET", "CLEAR"]).optional().default("KEEP"),
    status: z.enum(["ACTIVE", "INACTIVE", "RESIGNED"]),
    leftOn: optionalDateStr,
  })
  .refine(
    (data) => !data.leftOn || data.leftOn >= data.joinedOn,
    "Tanggal berhenti harus sama dengan atau setelah tanggal bergabung."
  );

export const softDeleteMemberSchema = z.object({
  memberId: z.string().uuid().max(36),
  version: z.number().int().min(1).max(1_000_000),
});

export const nikLookupSchema = z.object({
  nik: z
    .string()
    .trim()
    .max(24)
    .transform((v) => v.replace(/[\s-]/g, ""))
    .refine((v) => /^\d{16}$/.test(v), "Pencarian NIK wajib tepat 16 digit angka."),
});

export const revealNikSchema = z.object({
  memberId: z.string().uuid().max(36),
});

export const addPositionHistorySchema = z
  .object({
    memberId: z.string().uuid().max(36),
    positionId: z.string().uuid().max(36),
    startDate: requiredDateStr,
    endDate: optionalDateStr,
    decreeRef: optionalText(120),
    notes: optionalText(500),
  })
  .refine(
    (data) => !data.endDate || data.endDate >= data.startDate,
    "Tanggal selesai jabatan tidak boleh mendahului tanggal mulai."
  );

export const endPositionHistorySchema = z.object({
  historyId: z.string().uuid().max(36),
  memberId: z.string().uuid().max(36),
  endDate: requiredDateStr,
});

export const upsertPositionSchema = z.object({
  id: z.string().uuid().max(36).optional(),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(2)
    .max(40)
    .regex(/^[A-Z0-9_]+$/, "Kode jabatan hanya huruf kapital, angka, dan garis bawah."),
  name: z.string().trim().min(2).max(100),
  category: z.enum(["PEMBINA", "PENGURUS", "PENGAWAS", "ANGGOTA", "LAINNYA"]),
  sortOrder: z.coerce.number().int().min(0).max(9999),
  showInStructure: z.boolean(),
  isActive: z.boolean(),
});

export type CreateMemberInput = z.input<typeof createMemberSchema>;
export type UpdateMemberInput = z.input<typeof updateMemberSchema>;
export type AddPositionHistoryInput = z.input<typeof addPositionHistorySchema>;
export type UpsertPositionInput = z.infer<typeof upsertPositionSchema>;
