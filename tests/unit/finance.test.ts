import { describe, it, expect } from "vitest";
import {
  formatRupiah,
  formatRupiahDigits,
  parseRupiahBigInt,
  positiveRupiahSchema,
} from "@/lib/money";
import { createManualJournalSchema, reopenPeriodSchema } from "@/modules/finance";

describe("Unit Tests Fase 4a: Presisi Uang BigInt & Validasi Jurnal", () => {
  it("parseRupiahBigInt dan formatRupiah memproses nominal besar secara eksak tanpa float", () => {
    const bigVal = "9007199254740995"; // melebihi Number.MAX_SAFE_INTEGER
    const parsed = parseRupiahBigInt(bigVal);
    expect(parsed).toBe(BigInt("9007199254740995"));
    expect(formatRupiahDigits(bigVal)).toBe("9.007.199.254.740.995");
    expect(formatRupiah(parsed)).toContain("9.007.199.254.740.995");

    expect(() => parseRupiahBigInt("1000.5")).toThrow();
    expect(positiveRupiahSchema.safeParse("0").success).toBe(false);
    expect(positiveRupiahSchema.safeParse("1500000").data).toBe(BigInt(1500000));
  });

  it("createManualJournalSchema menolak jurnal tidak seimbang atau satu baris mengisi kedua sisi", () => {
    const acc1 = "11111111-1111-4111-8111-111111111111";
    const acc2 = "22222222-2222-4222-8222-222222222222";

    const unbalanced = createManualJournalSchema.safeParse({
      entryDate: "2026-01-15",
      description: "Uji tidak seimbang",
      lines: [
        { accountId: acc1, debit: "100000", credit: "0" },
        { accountId: acc2, debit: "0", credit: "99999" },
      ],
    });
    expect(unbalanced.success).toBe(false);

    const bothSides = createManualJournalSchema.safeParse({
      entryDate: "2026-01-15",
      description: "Uji dua sisi sekaligus",
      lines: [
        { accountId: acc1, debit: "100000", credit: "100000" },
        { accountId: acc2, debit: "0", credit: "0" },
      ],
    });
    expect(bothSides.success).toBe(false);

    const balanced = createManualJournalSchema.safeParse({
      entryDate: "2026-01-15",
      description: "Jurnal manual valid",
      lines: [
        { accountId: acc1, debit: "2500000", credit: "0" },
        {
          accountId: acc2,
          debit: "0",
          credit: "2500000",
          netAssetClass: "WITHOUT_RESTRICTION",
        },
      ],
    });
    expect(balanced.success).toBe(true);
  });

  it("reopenPeriodSchema mewajibkan alasan minimal 10 karakter", () => {
    const pid = "33333333-3333-4333-8333-333333333333";
    expect(
      reopenPeriodSchema.safeParse({ periodId: pid, reason: "pendek" }).success
    ).toBe(false);
    expect(
      reopenPeriodSchema.safeParse({
        periodId: pid,
        reason: "Koreksi pencatatan bukti kuitansi bulan Januari.",
      }).success
    ).toBe(true);
  });
});
