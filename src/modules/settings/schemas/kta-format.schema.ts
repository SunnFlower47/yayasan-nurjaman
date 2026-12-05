import { z } from "zod";

export const KTA_NUMBER_FORMAT_KEY = "kta_number_format";

export const ALLOWED_KTA_TOKENS = [
  "{PREFIX}",
  "{YYYY}",
  "{YY}",
  "{MM}",
  "{SEQ}",
] as const;

const KNOWN_TOKEN_SET = new Set<string>(ALLOWED_KTA_TOKENS);

export const ktaNumberFormatSchema = z
  .object({
    template: z
      .string()
      .trim()
      .min(5, "Templat format KTA minimal 5 karakter.")
      .max(40, "Templat format KTA maksimal 40 karakter.")
      .regex(
        /^[A-Za-z0-9\-/_{}]+$/,
        "Templat hanya boleh berisi huruf, angka, '-', '/', '_', dan token {TOKEN}."
      ),
    prefix: z
      .string()
      .trim()
      .min(1, "Prefix nomor KTA wajib diisi.")
      .max(16, "Prefix nomor KTA maksimal 16 karakter.")
      .regex(
        /^[A-Za-z0-9\-/_]+$/,
        "Prefix hanya boleh berisi huruf, angka, '-', '/', atau '_'."
      ),
    padLength: z.coerce
      .number()
      .int("Jumlah digit harus bilangan bulat.")
      .min(3, "Jumlah digit urut minimal 3.")
      .max(8, "Jumlah digit urut maksimal 8."),
    resetYearly: z.boolean(),
  })
  .superRefine((val, ctx) => {
    if (!val.template.includes("{SEQ}")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["template"],
        message: "Templat wajib memuat token {SEQ} untuk nomor urut otomatis.",
      });
    }

    const stripped = val.template.replace(/\{[A-Z]+\}/g, (match) => {
      if (!KNOWN_TOKEN_SET.has(match)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["template"],
          message: `Token '${match}' tidak dikenali. Gunakan ${ALLOWED_KTA_TOKENS.join(", ")}.`,
        });
      }
      return "";
    });

    if (stripped.includes("{") || stripped.includes("}")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["template"],
        message:
          "Kurung kurawal pada templat harus berupa token huruf kapital yang valid.",
      });
    }
  });

export type KtaNumberFormatConfig = z.infer<typeof ktaNumberFormatSchema>;

export interface KtaFormatWithSequence {
  config: KtaNumberFormatConfig;
  currentNextValue: number;
  sequenceYear: number | null;
  updatedAt: string | null;
}

export const DEFAULT_KTA_NUMBER_FORMAT: KtaNumberFormatConfig = {
  template: "{PREFIX}{YYYY}-{SEQ}",
  prefix: "KTA-",
  padLength: 5,
  resetYearly: true,
};

export function parseKtaFormatJson(raw: unknown): KtaNumberFormatConfig {
  const parsed = ktaNumberFormatSchema.safeParse(raw);
  return parsed.success ? parsed.data : { ...DEFAULT_KTA_NUMBER_FORMAT };
}

export function formatKtaNumber(
  config: KtaNumberFormatConfig,
  seqValue: bigint | number,
  issueDate: Date = new Date()
): string {
  const yyyy = String(issueDate.getUTCFullYear());
  const yy = yyyy.slice(-2);
  const mm = String(issueDate.getUTCMonth() + 1).padStart(2, "0");
  const seq = String(seqValue).padStart(config.padLength, "0");

  return config.template
    .replaceAll("{PREFIX}", config.prefix)
    .replaceAll("{YYYY}", yyyy)
    .replaceAll("{YY}", yy)
    .replaceAll("{MM}", mm)
    .replaceAll("{SEQ}", seq);
}
