import { z } from "zod";
import { nonNegativeRupiahSchema } from "@/lib/money";

const optionalText = (maxLen: number) =>
  z
    .string()
    .trim()
    .max(maxLen, `Maksimal ${maxLen} karakter.`)
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null));

const dateStrSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal wajib YYYY-MM-DD.");

export const accountTypeSchema = z.enum([
  "ASSET",
  "LIABILITY",
  "NET_ASSET",
  "REVENUE",
  "EXPENSE",
]);

export const normalBalanceSchema = z.enum(["DEBIT", "CREDIT"]);
export const cashFlowCategorySchema = z.enum(["OPERATING", "INVESTING", "FINANCING"]);
export const expenseFunctionSchema = z.enum(["PROGRAM", "GENERAL_ADMIN", "FUNDRAISING"]);
export const netAssetClassSchema = z.enum(["WITHOUT_RESTRICTION", "WITH_RESTRICTION"]);

export const upsertCoaSchema = z.object({
  id: z.string().uuid().max(36).optional(),
  code: z
    .string()
    .trim()
    .min(2, "Kode akun minimal 2 karakter.")
    .max(30)
    .regex(/^[A-Za-z0-9.-]+$/, "Kode akun hanya huruf, angka, titik, atau strip."),
  name: z.string().trim().min(2, "Nama akun minimal 2 karakter.").max(150),
  type: accountTypeSchema,
  normalBalance: normalBalanceSchema,
  parentId: z.string().uuid().max(36).nullable().optional(),
  isPostable: z.boolean(),
  isCashBank: z.boolean(),
  cashFlowCategory: cashFlowCategorySchema.nullable().optional(),
  expenseFunction: expenseFunctionSchema.nullable().optional(),
  isActive: z.boolean(),
  notes: optionalText(500),
});

export const upsertCashBankSchema = z.object({
  id: z.string().uuid().max(36).optional(),
  accountId: z.string().uuid("Pilih akun COA kas/bank yang valid.").max(36),
  name: z.string().trim().min(2, "Nama rekening/kas minimal 2 karakter.").max(120),
  kind: z.enum(["CASH", "BANK"]),
  bankName: optionalText(100),
  accountNumber: optionalText(60),
  holderName: optionalText(120),
  isActive: z.boolean(),
});

export const createFiscalYearSchema = z.object({
  year: z.coerce.number().int().min(2020).max(2099),
});

export const closePeriodSchema = z.object({
  periodId: z.string().uuid().max(36),
});

export const reopenPeriodSchema = z.object({
  periodId: z.string().uuid().max(36),
  reason: z
    .string()
    .trim()
    .min(10, "Alasan pembukaan kembali periode minimal 10 karakter.")
    .max(500),
});

export const journalLineInputSchema = z
  .object({
    accountId: z.string().uuid("Pilih akun tujuan.").max(36),
    debit: nonNegativeRupiahSchema,
    credit: nonNegativeRupiahSchema,
    memo: optionalText(300),
    netAssetClass: netAssetClassSchema.nullable().optional(),
  })
  .refine(
    (line) =>
      (line.debit > BigInt(0) && line.credit === BigInt(0)) ||
      (line.credit > BigInt(0) && line.debit === BigInt(0)),
    "Setiap baris jurnal wajib mengisi tepat salah satu antara Debit atau Kredit (> Rp 0)."
  );

export const createManualJournalSchema = z
  .object({
    entryDate: dateStrSchema,
    description: z
      .string()
      .trim()
      .min(3, "Keterangan jurnal minimal 3 karakter.")
      .max(500),
    lines: z
      .array(journalLineInputSchema)
      .min(2, "Jurnal umum minimal terdiri dari 2 baris berimbang.")
      .max(100),
  })
  .refine((data) => {
    let debitSum = BigInt(0);
    let creditSum = BigInt(0);
    for (const l of data.lines) {
      debitSum += l.debit;
      creditSum += l.credit;
    }
    return debitSum > BigInt(0) && debitSum === creditSum;
  }, "Total Debit dan Total Kredit wajib seimbang (> Rp 0).");

export const postJournalSchema = z.object({
  entryId: z.string().uuid().max(36),
  version: z.number().int().min(1).max(1_000_000),
});

export const voidJournalSchema = z.object({
  entryId: z.string().uuid().max(36),
  version: z.number().int().min(1).max(1_000_000),
  reason: z.string().trim().min(5, "Alasan void minimal 5 karakter.").max(500),
});

export type UpsertCoaInput = z.input<typeof upsertCoaSchema>;
export type UpsertCashBankInput = z.input<typeof upsertCashBankSchema>;
export type CreateManualJournalInput = z.input<typeof createManualJournalSchema>;
