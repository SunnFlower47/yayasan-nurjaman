import { z } from "zod";

export const reauthSchema = z.object({
  password: z
    .string()
    .min(1, "Kata sandi wajib diisi.")
    .max(128, "Kata sandi maksimal 128 karakter."),
  totpCode: z
    .string()
    .trim()
    .max(6, "Kode TOTP maksimal 6 digit.")
    .regex(/^\d{6}$/, "Kode TOTP wajib 6 digit angka."),
});

export type ReauthInput = z.infer<typeof reauthSchema>;
