import { z } from "zod";
import { nonNegativeRupiahSchema, positiveRupiahSchema } from "@/lib/money";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const upsertRestrictedFundSchema = z.object({
  id: z.string().uuid().optional(),
  code: z
    .string()
    .trim()
    .min(3, "Kode dana minimal 3 karakter.")
    .max(40)
    .regex(/^[A-Z0-9-]+$/, "Gunakan huruf kapital, angka, dan tanda hubung (-)."),
  name: z.string().trim().min(3, "Nama dana minimal 3 karakter.").max(160),
  purpose: z.string().trim().min(3, "Tujuan pembatasan minimal 3 karakter.").max(500),
  donorPartyId: z.string().uuid().optional().nullable(),
  restrictionType: z.enum(["PURPOSE", "TIME", "PURPOSE_AND_TIME"]),
  expiresOn: z.string().regex(DATE_RE).optional().nullable().or(z.literal("")),
  targetAmount: positiveRupiahSchema.optional().nullable(),
  status: z.enum(["ACTIVE", "FULLY_RELEASED", "EXPIRED", "CLOSED"]).default("ACTIVE"),
  notes: z.string().trim().max(500).optional().nullable(),
});

export const createReleaseSchema = z.object({
  restrictedFundId: z.string().uuid("Dana terikat wajib dipilih."),
  releaseDate: z.string().regex(DATE_RE, "Tanggal wajib YYYY-MM-DD."),
  amount: positiveRupiahSchema,
  reason: z.enum(["PURPOSE_MET", "TIME_EXPIRED", "OTHER"]),
  transactionId: z.string().uuid().optional().nullable(),
  releaseOutAccountCode: z.string().trim().min(2).max(20).default("5-9100"),
  releaseInAccountCode: z.string().trim().min(2).max(20).default("4-2100"),
  notes: z.string().trim().max(500).optional().nullable(),
});

export const createInKindDonationSchema = z
  .object({
    donationDate: z.string().regex(DATE_RE, "Tanggal wajib YYYY-MM-DD."),
    donorPartyId: z.string().uuid().optional().nullable(),
    description: z.string().trim().min(3, "Deskripsi minimal 3 karakter.").max(500),
    quantity: z
      .string()
      .trim()
      .regex(/^\d+(?:\.\d{1,3})?$/, "Kuantitas maksimal 3 angka desimal.")
      .optional()
      .nullable()
      .or(z.literal("")),
    unit: z.string().trim().max(40).optional().nullable(),
    estimatedValue: positiveRupiahSchema,
    valuationBasis: z.string().trim().max(300).optional().nullable(),
    netAssetClass: z.enum(["WITHOUT_RESTRICTION", "WITH_RESTRICTION"]),
    restrictedFundId: z.string().uuid().optional().nullable(),
    isRecognized: z.boolean().default(true),
    assetAccountId: z.string().uuid().optional().nullable(),
    revenueAccountId: z.string().uuid().optional().nullable(),
  })
  .superRefine((val, ctx) => {
    if (val.isRecognized) {
      if (!val.assetAccountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Akun aset/persediaan wajib dipilih bila diakui di neraca.",
          path: ["assetAccountId"],
        });
      }
      if (!val.revenueAccountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Akun pendapatan non-kas wajib dipilih bila diakui di neraca.",
          path: ["revenueAccountId"],
        });
      }
    }
  });

export const createBudgetVersionSchema = z.object({
  fiscalYearId: z.string().uuid("Tahun buku wajib dipilih."),
  name: z.string().trim().min(3, "Nama pagu minimal 3 karakter.").max(160),
  notes: z.string().trim().max(500).optional().nullable(),
  copyFromVersionId: z.string().uuid().optional().nullable(),
});

export const upsertBudgetLineSchema = z.object({
  budgetVersionId: z.string().uuid(),
  accountId: z.string().uuid("Akun COA wajib dipilih."),
  periodNo: z.number().int().min(1).max(12).optional().nullable(),
  amount: nonNegativeRupiahSchema,
  notes: z.string().trim().max(300).optional().nullable(),
});

export const approveBudgetSchema = z.object({
  budgetVersionId: z.string().uuid(),
});

export type UpsertRestrictedFundInput = z.infer<typeof upsertRestrictedFundSchema>;
export type CreateReleaseInput = z.infer<typeof createReleaseSchema>;
export type CreateInKindInput = z.infer<typeof createInKindDonationSchema>;
export type CreateBudgetVersionInput = z.infer<typeof createBudgetVersionSchema>;
export type UpsertBudgetLineInput = z.infer<typeof upsertBudgetLineSchema>;
