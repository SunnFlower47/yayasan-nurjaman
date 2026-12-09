import { z } from "zod";
import { nonNegativeRupiahSchema, positiveRupiahSchema } from "@/lib/money";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const upsertPartySchema = z
  .object({
    id: z.string().uuid().optional(),
    name: z.string().trim().min(2, "Nama pihak minimal 2 karakter.").max(160),
    isDonor: z.boolean().default(false),
    isVendor: z.boolean().default(false),
    isBeneficiary: z.boolean().default(false),
    taxId: z
      .string()
      .trim()
      .max(32)
      .optional()
      .nullable()
      .refine((v) => !v || /^[\d.\-A-Za-z]+$/.test(v), {
        message: "Format NPWP/NIK tidak valid.",
      }),
    address: z.string().trim().max(500).optional().nullable(),
    phone: z.string().trim().max(40).optional().nullable(),
    email: z
      .string()
      .trim()
      .email("Format surel tidak valid.")
      .optional()
      .nullable()
      .or(z.literal("")),
    notes: z.string().trim().max(500).optional().nullable(),
  })
  .refine((d) => d.isDonor || d.isVendor || d.isBeneficiary, {
    message: "Pilih minimal satu peran pihak (Donatur, Vendor, atau Penerima Manfaat).",
  });

export const upsertCategorySchema = z.object({
  id: z.string().uuid().optional(),
  type: z.enum(["INCOME", "EXPENSE"]),
  name: z.string().trim().min(2, "Nama kategori minimal 2 karakter.").max(120),
  accountId: z.string().uuid("Akun COA wajib dipilih."),
  defaultNetAssetClass: z
    .enum(["WITHOUT_RESTRICTION", "WITH_RESTRICTION"])
    .optional()
    .nullable(),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
});

export const createTransactionSchema = z
  .object({
    id: z.string().uuid().optional(),
    version: z.number().int().positive().optional(),
    type: z.enum(["INCOME", "EXPENSE", "TRANSFER"]),
    txnDate: z.string().regex(DATE_RE, "Tanggal wajib format YYYY-MM-DD."),
    cashBankAccountId: z.string().uuid("Rekening kas/bank wajib dipilih."),
    counterAccountId: z.string().uuid().optional().nullable(),
    categoryId: z.string().uuid().optional().nullable(),
    partyId: z.string().uuid().optional().nullable(),
    projectId: z.string().uuid().optional().nullable(),
    restrictedFundId: z.string().uuid().optional().nullable(),
    netAssetClass: z
      .enum(["WITHOUT_RESTRICTION", "WITH_RESTRICTION"])
      .optional()
      .nullable(),
    amount: positiveRupiahSchema,
    description: z.string().trim().min(3, "Uraian minimal 3 karakter.").max(500),
    referenceNo: z.string().trim().max(80).optional().nullable(),
  })
  .superRefine((val, ctx) => {
    if (val.type === "TRANSFER") {
      if (!val.counterAccountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Rekening tujuan transfer wajib dipilih.",
          path: ["counterAccountId"],
        });
      } else if (val.counterAccountId === val.cashBankAccountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Rekening tujuan transfer tidak boleh sama dengan rekening asal.",
          path: ["counterAccountId"],
        });
      }
      return;
    }

    if (!val.categoryId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Kategori transaksi wajib dipilih.",
        path: ["categoryId"],
      });
    }
    if (!val.netAssetClass) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Klasifikasi aset neto ISAK 35 wajib dipilih.",
        path: ["netAssetClass"],
      });
    }
  });

export const voidTransactionSchema = z.object({
  transactionId: z.string().uuid(),
  version: z.number().int().positive(),
  reason: z.string().trim().min(5, "Alasan pembatalan minimal 5 karakter.").max(500),
});

export const upsertApprovalPolicySchema = z
  .object({
    id: z.string().uuid().optional(),
    name: z.string().trim().min(3, "Nama kebijakan minimal 3 karakter.").max(120),
    appliesTo: z.enum(["INCOME", "EXPENSE", "TRANSFER", "MANUAL_JOURNAL", "VOID"]),
    minAmount: nonNegativeRupiahSchema,
    maxAmount: nonNegativeRupiahSchema.optional().nullable(),
    requiredRoleId: z.string().uuid("Peran penyetuju wajib dipilih."),
    stepsRequired: z.number().int().min(1).max(5).default(1),
    forbidSelfApproval: z.boolean().default(true),
    priority: z.number().int().min(-1000).max(1000).default(0),
    isActive: z.boolean().default(true),
  })
  .refine(
    (d) =>
      d.maxAmount === null || d.maxAmount === undefined || d.maxAmount >= d.minAmount,
    {
      message: "Batas maksimal harus lebih besar atau sama dengan batas minimal.",
      path: ["maxAmount"],
    }
  );

export const decideApprovalSchema = z.object({
  requestId: z.string().uuid(),
  decision: z.enum(["APPROVE", "REJECT"]),
  comment: z.string().trim().max(500).optional().nullable(),
});

export type UpsertPartyInput = z.infer<typeof upsertPartySchema>;
export type UpsertCategoryInput = z.infer<typeof upsertCategorySchema>;
export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
export type UpsertApprovalPolicyInput = z.infer<typeof upsertApprovalPolicySchema>;
export type DecideApprovalInput = z.infer<typeof decideApprovalSchema>;
