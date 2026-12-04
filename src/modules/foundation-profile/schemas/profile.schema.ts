import { z } from "zod";
import { isSafeHttpUrl } from "./url-validator";

export const updateFoundationProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Nama yayasan minimal 3 karakter.")
    .max(200, "Nama yayasan maksimal 200 karakter."),
  shortName: z
    .string()
    .trim()
    .max(50, "Nama singkat maksimal 50 karakter.")
    .optional()
    .nullable(),
  tagline: z
    .string()
    .trim()
    .max(255, "Slogan maksimal 255 karakter.")
    .optional()
    .nullable(),
  description: z
    .string()
    .trim()
    .min(10, "Deskripsi yayasan minimal 10 karakter.")
    .max(5000, "Deskripsi maksimal 5000 karakter."),
  history: z
    .string()
    .trim()
    .max(10000, "Sejarah maksimal 10000 karakter.")
    .optional()
    .nullable(),
  vision: z
    .string()
    .trim()
    .max(2000, "Visi maksimal 2000 karakter.")
    .optional()
    .nullable(),
  address: z
    .string()
    .trim()
    .min(5, "Alamat minimal 5 karakter.")
    .max(500, "Alamat maksimal 500 karakter."),
  mapUrl: z
    .string()
    .trim()
    .max(1000, "Tautan peta maksimal 1000 karakter.")
    .refine(
      isSafeHttpUrl,
      "Tautan peta harus berupa URL http:// atau https:// yang valid."
    )
    .optional()
    .nullable(),
  phone: z
    .string()
    .trim()
    .max(30, "Nomor telepon maksimal 30 karakter.")
    .optional()
    .nullable(),
  email: z.string().trim().max(100, "Email maksimal 100 karakter.").optional().nullable(),
  deedNo: z
    .string()
    .trim()
    .max(100, "Nomor akta maksimal 100 karakter.")
    .optional()
    .nullable(),
  deedDate: z.string().trim().max(20).optional().nullable(),
  decreeNo: z
    .string()
    .trim()
    .max(100, "Nomor SK maksimal 100 karakter.")
    .optional()
    .nullable(),
  decreeDate: z.string().trim().max(20).optional().nullable(),
  letterheadNote: z
    .string()
    .trim()
    .max(500, "Kop surat maksimal 500 karakter.")
    .optional()
    .nullable(),
  logoAssetId: z.string().uuid("ID aset logo tidak valid.").optional().nullable(),
  faviconAssetId: z.string().uuid("ID aset favicon tidak valid.").optional().nullable(),
  heroAssetId: z.string().uuid("ID aset hero tidak valid.").optional().nullable(),
  version: z.number().int().min(1, "Versi profil wajib bernilai positif."),
});

export type UpdateFoundationProfileInput = z.infer<typeof updateFoundationProfileSchema>;
