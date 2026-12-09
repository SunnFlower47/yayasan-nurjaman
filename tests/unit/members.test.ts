import { describe, it, expect } from "vitest";
import { computeNikBlindIndex, maskNik, normalizeNik } from "@/lib/crypto";
import {
  buildCsvString,
  generateMemberImportTemplateCsv,
  parseCsvRecords,
  sanitizeCsvCell,
  updateMemberKtaSchema,
} from "@/modules/members";

describe("Unit Tests Fase 3a: Normalisasi, Blind Index, dan Masking NIK", () => {
  const sampleSecret = "unit-test-blind-index-secret-minimum-32-bytes";

  it("normalizeNik membersihkan spasi/strip dan memvalidasi tepat 16 digit", () => {
    expect(normalizeNik("3201-1234-5678-9012")).toBe("3201123456789012");
    expect(normalizeNik(" 3201 1234 5678 9012 ")).toBe("3201123456789012");
    expect(() => normalizeNik("320112345678901")).toThrow(/16 digit/);
    expect(() => normalizeNik("320112345678901a")).toThrow(/16 digit/);
  });

  it("computeNikBlindIndex deterministik setelah normalisasi dan bergantung pada secret", () => {
    const h1 = computeNikBlindIndex("3201123456789012", sampleSecret);
    const h2 = computeNikBlindIndex("3201-1234-5678-9012", sampleSecret);
    const h3 = computeNikBlindIndex(
      "3201123456789012",
      "other-blind-index-secret-minimum-32-characters"
    );

    expect(h1).toBe(h2);
    expect(h1).toHaveLength(64);
    expect(h1).not.toBe(h3);
    expect(h1).not.toContain("3201123456789012");
  });

  it("maskNik hanya menampilkan 4 digit terakhir", () => {
    expect(maskNik("3201123456789012")).toBe("************9012");
    expect(maskNik(null)).toBeNull();
    expect(maskNik(undefined)).toBeNull();
  });

  it("updateMemberKtaSchema mewajibkan ktaIssuedOn ketika status ISSUED", () => {
    const validUuid = "11111111-1111-4111-8111-111111111111";
    const missingDate = updateMemberKtaSchema.safeParse({
      memberId: validUuid,
      version: 1,
      ktaStatus: "ISSUED",
      ktaNo: "KTA-001",
      ktaIssuedOn: "",
    });
    expect(missingDate.success).toBe(false);

    const validIssued = updateMemberKtaSchema.safeParse({
      memberId: validUuid,
      version: 1,
      ktaStatus: "ISSUED",
      ktaNo: "KTA-001",
      ktaIssuedOn: "2026-12-04",
    });
    expect(validIssued.success).toBe(true);

    const validNotIssued = updateMemberKtaSchema.safeParse({
      memberId: validUuid,
      version: 1,
      ktaStatus: "NOT_ISSUED",
      ktaNo: "",
      ktaIssuedOn: "",
    });
    expect(validNotIssued.success).toBe(true);

    const validInProcess = updateMemberKtaSchema.safeParse({
      memberId: validUuid,
      version: 1,
      ktaStatus: "IN_PROCESS",
      ktaNo: "",
      ktaIssuedOn: "",
    });
    expect(validInProcess.success).toBe(true);

    const validReadyPickup = updateMemberKtaSchema.safeParse({
      memberId: validUuid,
      version: 1,
      ktaStatus: "READY_PICKUP",
      ktaNo: "",
      ktaIssuedOn: "",
    });
    expect(validReadyPickup.success).toBe(true);
  });

  it("sanitizeCsvCell menetralkan formula injection dan buildCsvString aman untuk kutip/koma", () => {
    expect(sanitizeCsvCell("=SUM(A1:A5)")).toBe("'=SUM(A1:A5)");
    expect(sanitizeCsvCell("+cmd|'/C calc'!A0")).toBe("'+cmd|'/C calc'!A0");
    expect(sanitizeCsvCell("-10+20")).toBe("'-10+20");
    expect(sanitizeCsvCell("@SUM(1,2)")).toBe("'@SUM(1,2)");
    expect(sanitizeCsvCell("\t=1")).toBe("'\t=1");
    expect(sanitizeCsvCell(" =cmd")).toBe("' =cmd");
    expect(sanitizeCsvCell("Budi, S.Pd.")).toBe("Budi, S.Pd.");

    const csv = buildCsvString(
      ["nama", "catatan"],
      [
        ["=1+1", 'Kutip "ganda", dan koma'],
        ["Aman", "Baris\nkedua"],
      ]
    );
    const parsed = parseCsvRecords(csv);
    expect(parsed).toEqual([
      ["nama", "catatan"],
      ["'=1+1", 'Kutip "ganda", dan koma'],
      ["Aman", "Baris\nkedua"],
    ]);
  });

  it("generateMemberImportTemplateCsv tidak menyertakan member_no dan valid diparsing", () => {
    const template = generateMemberImportTemplateCsv();
    const parsed = parseCsvRecords(template);
    expect(parsed[0]).not.toContain("member_no");
    expect(parsed[0]).toContain("full_name");
    expect(parsed[0]).toContain("joined_on");
    expect(parsed.length).toBeGreaterThanOrEqual(2);
  });
});
