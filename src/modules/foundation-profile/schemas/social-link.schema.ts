import { z } from "zod";
import { isSafeHttpUrl } from "./url-validator";

export const socialLinkItemSchema = z.object({
  id: z.string().uuid("ID tautan sosial tidak valid.").optional(),
  platform: z
    .string()
    .trim()
    .min(2, "Nama platform minimal 2 karakter.")
    .max(50, "Nama platform maksimal 50 karakter."),
  url: z
    .string()
    .trim()
    .url("Tautan URL tidak valid.")
    .max(500, "URL maksimal 500 karakter.")
    .refine(isSafeHttpUrl, "URL hanya boleh menggunakan protokol http:// atau https://."),
  sortOrder: z
    .number()
    .int()
    .min(0, "Urutan minimal 0.")
    .max(999, "Urutan maksimal 999."),
  isActive: z.boolean().default(true),
});

export const updateSocialLinksSchema = z.object({
  socialLinks: z.array(socialLinkItemSchema).max(50, "Maksimal 50 tautan sosial."),
});

export type SocialLinkItemInput = z.infer<typeof socialLinkItemSchema>;
export type UpdateSocialLinksInput = z.infer<typeof updateSocialLinksSchema>;
