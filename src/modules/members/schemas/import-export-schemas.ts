import { z } from "zod";

const optionalText = (maxLen: number) =>
  z
    .string()
    .trim()
    .max(maxLen, `Teks melebihi batas ${maxLen} karakter.`)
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
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal bergabung wajib berformat YYYY-MM-DD.");

const optionalGenderStr = z
  .string()
  .trim()
  .toUpperCase()
  .optional()
  .refine((v) => !v || v === "L" || v === "P", "Jenis kelamin hanya L atau P.")
  .transform((v) => (v === "L" || v === "P" ? v : null));

const optionalCsvNikStr = z
  .string()
  .trim()
  .max(24, "Kolom NIK terlalu panjang.")
  .optional()
  .transform((v) => (v && v.length > 0 ? v.replace(/[\s-]/g, "") : null))
  .refine(
    (v) => v === null || /^\d{16}$/.test(v),
    "Kolom NIK harus kosong atau tepat 16 digit angka."
  );

export const csvImportRowSchema = z.object({
  fullName: z.string().trim().min(2, "Nama lengkap minimal 2 karakter.").max(150),
  gender: optionalGenderStr,
  birthPlace: optionalText(120),
  birthDate: optionalDateStr,
  nik: optionalCsvNikStr,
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
  ktaNo: optionalText(40),
  notes: optionalText(1000),
});

export const exportMembersQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.enum(["ALL", "ACTIVE", "INACTIVE", "RESIGNED"]).optional().default("ALL"),
  positionId: z.string().trim().max(36).optional(),
  ktaStatus: z
    .enum(["ALL", "NOT_ISSUED", "IN_PROCESS", "READY_PICKUP", "ISSUED"])
    .optional()
    .default("ALL"),
  includeNik: z.enum(["true", "false"]).optional().default("false"),
  fileFormat: z.enum(["csv", "xlsx", "pdf", "docx"]).optional().default("csv"),
});

export type ValidatedCsvImportRow = z.infer<typeof csvImportRowSchema>;
export type ExportMembersQuery = z.infer<typeof exportMembersQuerySchema>;
