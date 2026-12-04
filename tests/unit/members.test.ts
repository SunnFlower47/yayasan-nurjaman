import { describe, it, expect } from "vitest";
import { computeNikBlindIndex, maskNik, normalizeNik } from "@/lib/crypto";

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
});
