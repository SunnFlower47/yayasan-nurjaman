import { z } from "zod";

const ID_CURRENCY_FMT = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const ID_GROUP_FMT = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});

export function parseRupiahBigInt(raw: string | bigint): bigint {
  if (typeof raw === "bigint") return raw;
  const trimmed = raw.trim().replace(/^Rp\s*/i, "");
  if (!/^-?(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(trimmed)) {
    throw new Error("Nominal uang wajib berupa bilangan bulat Rupiah tanpa desimal.");
  }
  return BigInt(trimmed.replace(/\./g, ""));
}

export function formatRupiah(value: bigint | string): string {
  const amount = typeof value === "bigint" ? value : parseRupiahBigInt(value);
  return ID_CURRENCY_FMT.format(amount);
}

export function formatRupiahDigits(digits: string): string {
  if (!digits || !/^\d+$/.test(digits)) return "";
  return ID_GROUP_FMT.format(BigInt(digits));
}

export const positiveRupiahSchema = z
  .union([z.bigint(), z.string().trim()])
  .transform((val, ctx) => {
    try {
      const parsed = parseRupiahBigInt(val);
      if (parsed <= BigInt(0)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Nominal wajib lebih besar dari Rp 0.",
        });
        return z.NEVER;
      }
      return parsed;
    } catch {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Nominal wajib bilangan bulat Rupiah positif tanpa desimal.",
      });
      return z.NEVER;
    }
  });

export const nonNegativeRupiahSchema = z
  .union([z.bigint(), z.string().trim()])
  .transform((val, ctx) => {
    try {
      const parsed = parseRupiahBigInt(val);
      if (parsed < BigInt(0)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Nominal tidak boleh bernilai negatif.",
        });
        return z.NEVER;
      }
      return parsed;
    } catch {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Nominal wajib bilangan bulat Rupiah tanpa desimal.",
      });
      return z.NEVER;
    }
  });
