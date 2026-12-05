import { describe, expect, it } from "vitest";
import {
  DEFAULT_KTA_NUMBER_FORMAT,
  formatKtaNumber,
  ktaNumberFormatSchema,
  parseKtaFormatJson,
} from "@/modules/settings";
import { createMemberSchema } from "@/modules/members";

describe("Unit Pengaturan Format KTA & Skema Pendaftaran Anggota", () => {
  it("memformat nomor KTA menggunakan semua token resmi dengan benar", () => {
    const issueDate = new Date("2026-07-14T00:00:00.000Z");

    expect(formatKtaNumber(DEFAULT_KTA_NUMBER_FORMAT, 7, issueDate)).toBe(
      "KTA-2026-00007"
    );

    const custom = {
      template: "{PREFIX}{YY}/{MM}/{SEQ}",
      prefix: "YNBP-",
      padLength: 4,
      resetYearly: true,
    };
    expect(formatKtaNumber(custom, 42, issueDate)).toBe("YNBP-26/07/0042");
  });

  it("menolak templat format KTA tanpa {SEQ} atau berisi token tidak dikenal", () => {
    expect(
      ktaNumberFormatSchema.safeParse({
        template: "{PREFIX}{YYYY}",
        prefix: "KTA-",
        padLength: 5,
        resetYearly: true,
      }).success
    ).toBe(false);

    expect(
      ktaNumberFormatSchema.safeParse({
        template: "{PREFIX}{FOO}-{SEQ}",
        prefix: "KTA-",
        padLength: 5,
        resetYearly: true,
      }).success
    ).toBe(false);

    expect(
      ktaNumberFormatSchema.safeParse({
        template: "{PREFIX}{SEQ",
        prefix: "KTA-",
        padLength: 5,
        resetYearly: true,
      }).success
    ).toBe(false);
  });

  it("parseKtaFormatJson fallback ke default bila JSON di database rusak", () => {
    expect(parseKtaFormatJson({ template: "RUSAK" })).toEqual(DEFAULT_KTA_NUMBER_FORMAT);
    expect(parseKtaFormatJson(null)).toEqual(DEFAULT_KTA_NUMBER_FORMAT);
  });

  it("createMemberSchema memvalidasi positionId, decreeRef, dan ktaNo opsional", () => {
    const valid = createMemberSchema.safeParse({
      fullName: "Ahmad Nurjaman",
      joinedOn: "2026-05-01",
      positionId: "11111111-1111-4111-8111-111111111111",
      decreeRef: "SK/2026/01",
      ktaNo: "  KTA-MANUAL-001  ",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.positionId).toBe("11111111-1111-4111-8111-111111111111");
      expect(valid.data.ktaNo).toBe("KTA-MANUAL-001");
    }

    const blankOptional = createMemberSchema.safeParse({
      fullName: "Budi Santoso",
      joinedOn: "2026-05-01",
      positionId: "",
      ktaNo: "   ",
    });
    expect(blankOptional.success).toBe(true);
    if (blankOptional.success) {
      expect(blankOptional.data.positionId).toBeNull();
      expect(blankOptional.data.ktaNo).toBeNull();
    }

    const badPosition = createMemberSchema.safeParse({
      fullName: "Citra",
      joinedOn: "2026-05-01",
      positionId: "bukan-uuid",
    });
    expect(badPosition.success).toBe(false);
  });
});
