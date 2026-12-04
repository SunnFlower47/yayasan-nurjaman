import { z } from "zod";

export const missionItemSchema = z.object({
  id: z.string().uuid("ID misi tidak valid.").optional(),
  text: z
    .string()
    .trim()
    .min(3, "Teks misi minimal 3 karakter.")
    .max(1000, "Teks misi maksimal 1000 karakter."),
  sortOrder: z
    .number()
    .int()
    .min(0, "Urutan minimal 0.")
    .max(999, "Urutan maksimal 999."),
  isActive: z.boolean().default(true),
});

export const updateMissionsSchema = z.object({
  missions: z.array(missionItemSchema).max(50, "Maksimal 50 butir misi."),
});

export type MissionItemInput = z.infer<typeof missionItemSchema>;
export type UpdateMissionsInput = z.infer<typeof updateMissionsSchema>;
